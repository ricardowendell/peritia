// spec-contract-typed.test.mjs — model-free parity, purity and drift evidence
// for the SPEC-0228 strict TypeScript spec-contract extraction.
//
// Every contract/readiness/rendered Markdown value and canonical digest below
// was captured from the pre-extraction `scripts/lib/spec-contract.mjs`
// implementation at base commit 006cb95acb4fedeb95597c0d7c67b576aace8da1 before
// the typed owner existed. The oracle is embedded here (no new fixture file;
// scripts/lib/fixtures/spec-contracts.json stays frozen). Tests use only OS
// temp directories with cleanup, no network, model, repository or global writes.

import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import * as wrapper from "./spec-contract.mjs"
import * as typed from "../../src/capabilities/spec/contract.ts"
import { canonical } from "../../src/capabilities/evidence/contract.ts"
import { projectImplementationContract } from "./implementation-contract.mjs"
import { applyFrontierToReadiness } from "./decision-frontier.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "scripts", "spec-contract.mjs")

const MALFORMED_ORACLE = [
  {
    "name": "evaluate-accepted-risks-string",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "accepted_risks": "ab"
    },
    "expected": {
      "throws": "TypeError: (contract.accepted_risks ?? []).map is not a function"
    }
  },
  {
    "name": "evaluate-accepted-risks-set",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "accepted_risks": {
        "__set__": [
          {
            "id": "R-1",
            "owner": "a",
            "scope": "b"
          }
        ]
      }
    },
    "expected": {
      "throws": "TypeError: (contract.accepted_risks ?? []).map is not a function"
    }
  },
  {
    "name": "evaluate-accepted-risks-number",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "accepted_risks": 5
    },
    "expected": {
      "throws": "TypeError: number 5 is not iterable (cannot read property Symbol(Symbol.iterator))"
    }
  },
  {
    "name": "evaluate-accepted-risks-null-member",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "accepted_risks": [
        null
      ]
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'owner')"
    }
  },
  {
    "name": "evaluate-questions-set-depends",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "questions": [
        {
          "id": "Q-1",
          "blocking": false,
          "depends_on": {
            "__set__": [
              "Q-2"
            ]
          }
        }
      ]
    },
    "expected": {
      "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:611f838691a4127388064a3bcd28e8151d109a6f953340a62b0c5b7522093657\",\"spec\":{\"id\":null,\"status\":null,\"digest\":null,\"path\":null},\"profile\":\"standard\",\"status\":\"blocked\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"spec-id-missing\",\"message\":\"spec id is missing\"},{\"level\":\"incomplete\",\"code\":\"outcome-missing\",\"message\":\"User Outcome or Purpose is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"scope-missing\",\"message\":\"Scope is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"criteria-missing\",\"message\":\"Acceptance Criteria has no verifiable item\"},{\"level\":\"info\",\"code\":\"non-blocking-question\",\"message\":\"Q-1 is open and non-blocking\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"question-dependency-unknown\",\"message\":\"Q-1 depends on unknown question Q-2\",\"ref\":\"Q-1\"}],\"blocking_questions\":[],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":false,\"depends_on\":[\"Q-2\"]}],\"accepted_risks\":[],\"authorization\":false}"
    }
  },
  {
    "name": "evaluate-questions-string-depends",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "questions": [
        {
          "id": "Q-1",
          "blocking": false,
          "depends_on": "Q-2"
        }
      ]
    },
    "expected": {
      "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:f207809cf6bcc1c699857e53d68605aaef7aaaad3f0cf740db30fe5938e1d285\",\"spec\":{\"id\":null,\"status\":null,\"digest\":null,\"path\":null},\"profile\":\"standard\",\"status\":\"blocked\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"spec-id-missing\",\"message\":\"spec id is missing\"},{\"level\":\"incomplete\",\"code\":\"outcome-missing\",\"message\":\"User Outcome or Purpose is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"scope-missing\",\"message\":\"Scope is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"criteria-missing\",\"message\":\"Acceptance Criteria has no verifiable item\"},{\"level\":\"info\",\"code\":\"non-blocking-question\",\"message\":\"Q-1 is open and non-blocking\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"question-dependency-unknown\",\"message\":\"Q-1 depends on unknown question Q\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"question-dependency-unknown\",\"message\":\"Q-1 depends on unknown question -\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"question-dependency-unknown\",\"message\":\"Q-1 depends on unknown question 2\",\"ref\":\"Q-1\"}],\"blocking_questions\":[],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":false,\"depends_on\":[\"Q\",\"-\",\"2\"]}],\"accepted_risks\":[],\"authorization\":false}"
    }
  },
  {
    "name": "evaluate-questions-number-depends",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "questions": [
        {
          "id": "Q-1",
          "blocking": false,
          "depends_on": 5
        }
      ]
    },
    "expected": {
      "throws": "TypeError: number 5 is not iterable (cannot read property Symbol(Symbol.iterator))"
    }
  },
  {
    "name": "evaluate-questions-null-member",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "questions": [
        null
      ]
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'id')"
    }
  },
  {
    "name": "evaluate-questions-nonarray",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "questions": "ab"
    },
    "expected": {
      "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:533a98b08394ae8191a2b7a28984cc6e044be7bbeb5edda5afae04f9d8b97975\",\"spec\":{\"id\":null,\"status\":null,\"digest\":null,\"path\":null},\"profile\":\"standard\",\"status\":\"incomplete\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"spec-id-missing\",\"message\":\"spec id is missing\"},{\"level\":\"incomplete\",\"code\":\"outcome-missing\",\"message\":\"User Outcome or Purpose is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"scope-missing\",\"message\":\"Scope is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"criteria-missing\",\"message\":\"Acceptance Criteria has no verifiable item\"}],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}"
    }
  },
  {
    "name": "evaluate-criteria-null-member",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "criteria": [
        null
      ]
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'text')"
    }
  },
  {
    "name": "evaluate-criteria-empty-text",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "criteria": [
        {
          "id": "X",
          "text": ""
        }
      ]
    },
    "expected": {
      "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:38e495a36373901c39b6ee3246a398db7f5b1ed608d20108cd079b6dff7bff3b\",\"spec\":{\"id\":null,\"status\":null,\"digest\":null,\"path\":null},\"profile\":\"standard\",\"status\":\"incomplete\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"spec-id-missing\",\"message\":\"spec id is missing\"},{\"level\":\"incomplete\",\"code\":\"outcome-missing\",\"message\":\"User Outcome or Purpose is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"scope-missing\",\"message\":\"Scope is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"criterion-empty\",\"message\":\"X has no text\",\"ref\":\"X\"}],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}"
    }
  },
  {
    "name": "evaluate-risk-missing-fields",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "accepted_risks": [
        {}
      ]
    },
    "expected": {
      "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:355278690dff073446a4ea3bc91379c947bec538279a97d39e3d451299f26003\",\"spec\":{\"id\":null,\"status\":null,\"digest\":null,\"path\":null},\"profile\":\"standard\",\"status\":\"blocked\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"spec-id-missing\",\"message\":\"spec id is missing\"},{\"level\":\"incomplete\",\"code\":\"outcome-missing\",\"message\":\"User Outcome or Purpose is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"scope-missing\",\"message\":\"Scope is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"criteria-missing\",\"message\":\"Acceptance Criteria has no verifiable item\"},{\"level\":\"blocked\",\"code\":\"risk-missing-owner\",\"message\":\"undefined has no accepted-risk owner\"},{\"level\":\"blocked\",\"code\":\"risk-missing-scope\",\"message\":\"undefined has no accepted-risk scope\"}],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[{}],\"authorization\":false}"
    }
  },
  {
    "name": "evaluate-profile-null",
    "fn": "evaluate",
    "input": {
      "schema_version": "1.0.0",
      "profile": null
    },
    "expected": {
      "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:fc976c85971f791f6f65c84216b716e4d1993b815855a1c91ef30bf34896bee1\",\"spec\":{\"id\":null,\"status\":null,\"digest\":null,\"path\":null},\"profile\":\"standard\",\"status\":\"incomplete\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"spec-id-missing\",\"message\":\"spec id is missing\"},{\"level\":\"incomplete\",\"code\":\"outcome-missing\",\"message\":\"User Outcome or Purpose is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"scope-missing\",\"message\":\"Scope is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"criteria-missing\",\"message\":\"Acceptance Criteria has no verifiable item\"}],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}"
    }
  },
  {
    "name": "render-contract-missing-arrays",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      }
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of undefined (reading 'length')"
    }
  },
  {
    "name": "render-contract-criteria-string",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": "ab",
      "obligations": [],
      "questions": [],
      "accepted_risks": []
    },
    "expected": {
      "text": "SpecContract (no id) —\nstatus: unknown | profile: x | digest: undefined\ncriteria: 2 | obligations: 0 | questions: 0 | accepted risks: 0\nundefined: undefined\nundefined: undefined\n"
    }
  },
  {
    "name": "render-contract-criteria-object-length",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": {
        "length": 0
      },
      "obligations": [],
      "questions": [],
      "accepted_risks": []
    },
    "expected": {
      "throws": "TypeError: contract.criteria is not iterable"
    }
  },
  {
    "name": "render-contract-criteria-null-member",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [
        null
      ],
      "obligations": [],
      "questions": [],
      "accepted_risks": []
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'id')"
    }
  },
  {
    "name": "render-contract-obligation-null",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [],
      "obligations": [
        null
      ],
      "questions": [],
      "accepted_risks": []
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'applicability')"
    }
  },
  {
    "name": "render-contract-obligation-applicability-null",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [],
      "obligations": [
        {
          "applicability": null
        }
      ],
      "questions": [],
      "accepted_risks": []
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'condition')"
    }
  },
  {
    "name": "render-contract-question-missing-depends",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [],
      "obligations": [],
      "questions": [
        {
          "id": "Q-1",
          "blocking": false,
          "text": "q"
        }
      ],
      "accepted_risks": []
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of undefined (reading 'length')"
    }
  },
  {
    "name": "render-contract-question-null-depends",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [],
      "obligations": [],
      "questions": [
        {
          "id": "Q-1",
          "blocking": false,
          "depends_on": null,
          "text": "q"
        }
      ],
      "accepted_risks": []
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'length')"
    }
  },
  {
    "name": "render-contract-question-string-depends",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [],
      "obligations": [],
      "questions": [
        {
          "id": "Q-1",
          "blocking": false,
          "depends_on": "Q-2",
          "text": "q"
        }
      ],
      "accepted_risks": []
    },
    "expected": {
      "throws": "TypeError: question.depends_on.join is not a function"
    }
  },
  {
    "name": "render-contract-question-set-depends",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [],
      "obligations": [],
      "questions": [
        {
          "id": "Q-1",
          "blocking": false,
          "depends_on": {
            "__set__": [
              "Q-2"
            ]
          },
          "text": "q"
        }
      ],
      "accepted_risks": []
    },
    "expected": {
      "text": "SpecContract (no id) —\nstatus: unknown | profile: x | digest: undefined\ncriteria: 0 | obligations: 0 | questions: 1 | accepted risks: 0\nQ-1 [non-blocking]: q\n"
    }
  },
  {
    "name": "render-contract-risk-null",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [],
      "obligations": [],
      "questions": [],
      "accepted_risks": [
        null
      ]
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'id')"
    }
  },
  {
    "name": "render-contract-risk-missing-fields",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [],
      "obligations": [],
      "questions": [],
      "accepted_risks": [
        {
          "id": "R-1"
        }
      ]
    },
    "expected": {
      "text": "SpecContract (no id) —\nstatus: unknown | profile: x | digest: undefined\ncriteria: 0 | obligations: 0 | questions: 0 | accepted risks: 1\nR-1 accepted risk: owner (missing) scope (missing)\n"
    }
  },
  {
    "name": "render-contract-accepted-risks-string",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {
        "name": "x"
      },
      "criteria": [],
      "obligations": [],
      "questions": [],
      "accepted_risks": "ab"
    },
    "expected": {
      "text": "SpecContract (no id) —\nstatus: unknown | profile: x | digest: undefined\ncriteria: 0 | obligations: 0 | questions: 0 | accepted risks: 2\nundefined accepted risk: owner (missing) scope (missing)\nundefined accepted risk: owner (missing) scope (missing)\n"
    }
  },
  {
    "name": "render-contract-profile-missing-name",
    "fn": "renderContract",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": {},
      "criteria": [],
      "obligations": [],
      "questions": [],
      "accepted_risks": []
    },
    "expected": {
      "text": "SpecContract (no id) —\nstatus: unknown | profile: undefined | digest: undefined\ncriteria: 0 | obligations: 0 | questions: 0 | accepted risks: 0\n"
    }
  },
  {
    "name": "render-readiness-numeric-status",
    "fn": "renderReadiness",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": "x",
      "status": 5,
      "findings": []
    },
    "expected": {
      "throws": "TypeError: report.status.toUpperCase is not a function"
    }
  },
  {
    "name": "render-readiness-null-status",
    "fn": "renderReadiness",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": "x",
      "status": null,
      "findings": []
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'toUpperCase')"
    }
  },
  {
    "name": "render-readiness-missing-findings",
    "fn": "renderReadiness",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": "x",
      "status": "ready"
    },
    "expected": {
      "throws": "TypeError: report.findings is not iterable"
    }
  },
  {
    "name": "render-readiness-object-findings",
    "fn": "renderReadiness",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": "x",
      "status": "ready",
      "findings": {}
    },
    "expected": {
      "throws": "TypeError: report.findings is not iterable"
    }
  },
  {
    "name": "render-readiness-string-findings",
    "fn": "renderReadiness",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": "x",
      "status": "ready",
      "findings": "ab"
    },
    "expected": {
      "text": "SpecReadiness (no id): READY\nprofile: x | digest: unknown | authorization: false\n[undefined] undefined — undefined\n[undefined] undefined — undefined\n"
    }
  },
  {
    "name": "render-readiness-null-finding",
    "fn": "renderReadiness",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": "x",
      "status": "ready",
      "findings": [
        null
      ]
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of null (reading 'ref')"
    }
  },
  {
    "name": "render-readiness-missing-spec",
    "fn": "renderReadiness",
    "input": {
      "schema_version": "1.0.0",
      "profile": "x",
      "status": "ready",
      "findings": []
    },
    "expected": {
      "throws": "TypeError: Cannot read properties of undefined (reading 'id')"
    }
  },
  {
    "name": "render-readiness-empty-findings",
    "fn": "renderReadiness",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "profile": "x",
      "status": "ready",
      "findings": []
    },
    "expected": {
      "text": "SpecReadiness (no id): READY\nprofile: x | digest: unknown | authorization: false\nno findings\n"
    }
  },
  {
    "name": "render-readiness-missing-profile",
    "fn": "renderReadiness",
    "input": {
      "schema_version": "1.0.0",
      "spec": {},
      "status": "ready",
      "findings": []
    },
    "expected": {
      "text": "SpecReadiness (no id): READY\nprofile: undefined | digest: unknown | authorization: false\nno findings\n"
    }
  }
]

const ORACLE = {
  "captured_from": "006cb95acb4fedeb95597c0d7c67b576aace8da1",
  "constants": {
    "SPEC_CONTRACT_SCHEMA_VERSION": "1.0.0",
    "READINESS_SCHEMA_VERSION": "1.0.0",
    "DEFAULT_PROFILE": "standard",
    "PROFILES": [
      "trivial",
      "bug",
      "feature",
      "refactor",
      "spike",
      "data-migration"
    ],
    "MODALITIES": [
      "MUST NOT",
      "MUST",
      "SHOULD NOT",
      "SHOULD",
      "MAY"
    ]
  },
  "fixture_oracles": [
    {
      "name": "ready-feature",
      "path": "fixtures/ready-feature.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9001\",\"title\":\"Export summary\",\"status\":\"draft\",\"path\":\"fixtures/ready-feature.md\",\"digest\":\"sha256:e305bbb2f4c8a9a49f660b5c7a82db55f18a48c17560974bc3245d3ebb03f2a5\"},\"profile\":{\"name\":\"feature\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"User Outcome\",\"text\":\"A teammate can inspect a weekly summary.\"},\"scope\":{\"present\":true,\"text\":\"- The summary MUST include the period label.\\n- The reader MUST NOT receive raw secrets.\\n- When an export is requested, the server SHOULD record the request id (AC-3).\\n- The format MAY be Markdown (AC-1).\"},\"non_goals\":{\"present\":true,\"text\":\"- The writer MUST NOT send email.\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"A summary renders the period and item count.\",\"text_digest\":\"sha256:e3484b3524ddb55f89c7845eb96e2963fd563dcc6631ab4e4b69ba336861bb6f\",\"source\":{\"line\":24}},{\"id\":\"AC-2\",\"text\":\"Raw secret values are absent.\",\"text_digest\":\"sha256:b2a2ad120e1e099ec7f91fdecd182a0387d8c6c6e0a49c4ef375e0fb0326f560\",\"source\":{\"line\":25}},{\"id\":\"AC-3\",\"text\":\"Request ids are recorded when available.\",\"text_digest\":\"sha256:e77d49c69156d9520cf631c4b936c0daa76f56f098ed38ca79be924211d33d5f\",\"source\":{\"line\":26}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The summary MUST include the period label.\",\"text_digest\":\"sha256:71631863430616ac461844b413ecd238ce2cb8858738b398033ce0809252047c\",\"source\":{\"path\":\"fixtures/ready-feature.md\",\"section\":\"Scope\",\"line\":15},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}},{\"id\":\"OB-2\",\"modality\":\"MUST NOT\",\"quote\":\"The reader MUST NOT receive raw secrets.\",\"text_digest\":\"sha256:42557fca9ce88499a929a52652487d8407523a07df00ff9240194cf59f59e470\",\"source\":{\"path\":\"fixtures/ready-feature.md\",\"section\":\"Scope\",\"line\":16},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}},{\"id\":\"OB-3\",\"modality\":\"SHOULD\",\"quote\":\"When an export is requested, the server SHOULD record the request id (AC-3).\",\"text_digest\":\"sha256:f44f14ca866e3adb01cc255b9bd287fedef486e5c213050beedaf07450e0f713\",\"source\":{\"path\":\"fixtures/ready-feature.md\",\"section\":\"Scope\",\"line\":17},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":\"an export is requested\",\"profile\":\"feature\"},\"verification\":{\"criteria\":[\"AC-3\"]}},{\"id\":\"OB-4\",\"modality\":\"MAY\",\"quote\":\"The format MAY be Markdown (AC-1).\",\"text_digest\":\"sha256:82adeaeb7f6744b42bf37c375a425afd6accb0c21a7af567c240df358a4aa3ff\",\"source\":{\"path\":\"fixtures/ready-feature.md\",\"section\":\"Scope\",\"line\":18},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[\"AC-1\"]}},{\"id\":\"OB-5\",\"modality\":\"MUST NOT\",\"quote\":\"The writer MUST NOT send email.\",\"text_digest\":\"sha256:44374dd5dfea10f908cfe58da1cccbc10ed6cd8c4c6b3eaced0ab07458e1cdab\",\"source\":{\"path\":\"fixtures/ready-feature.md\",\"section\":\"Non-Goals\",\"line\":21},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}}],\"questions\":[{\"id\":\"Q-1\",\"text\":\"Should the label use the user timezone?\",\"blocking\":false,\"depends_on\":[],\"source\":{\"line\":29}}],\"accepted_risks\":[{\"id\":\"R-1\",\"statement\":\"Large exports may be slow\",\"owner\":\"@ops\",\"scope\":\"weekly summaries over one year\",\"source\":{\"line\":32}}],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:d56d0d80a5cdbac696101fc98d3d709ff2fbaa62204406531726912d640b2702\",\"spec\":{\"id\":\"SPEC-9001\",\"status\":\"draft\",\"digest\":\"sha256:e305bbb2f4c8a9a49f660b5c7a82db55f18a48c17560974bc3245d3ebb03f2a5\",\"path\":\"fixtures/ready-feature.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[{\"level\":\"info\",\"code\":\"non-blocking-question\",\"message\":\"Q-1 is open and non-blocking\",\"ref\":\"Q-1\"}],\"blocking_questions\":[],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":false,\"depends_on\":[]}],\"accepted_risks\":[{\"id\":\"R-1\",\"owner\":\"@ops\",\"scope\":\"weekly summaries over one year\"}],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9001 — Export summary\nstatus: draft | profile: feature | digest: sha256:e305bbb2f4c8a9a49f660b5c7a82db55f18a48c17560974bc3245d3ebb03f2a5\ncriteria: 3 | obligations: 5 | questions: 1 | accepted risks: 1\nAC-1: A summary renders the period and item count.\nAC-2: Raw secret values are absent.\nAC-3: Request ids are recorded when available.\nOB-1 [MUST]: The summary MUST include the period label.\nOB-2 [MUST NOT]: The reader MUST NOT receive raw secrets.\nOB-3 [SHOULD] when an export is requested: When an export is requested, the server SHOULD record the request id (AC-3).\nOB-4 [MAY]: The format MAY be Markdown (AC-1).\nOB-5 [MUST NOT]: The writer MUST NOT send email.\nQ-1 [non-blocking]: Should the label use the user timezone?\nR-1 accepted risk: owner @ops scope weekly summaries over one year\n",
      "render_readiness": "SpecReadiness SPEC-9001: READY\nprofile: feature | digest: sha256:e305bbb2f4c8a9a49f660b5c7a82db55f18a48c17560974bc3245d3ebb03f2a5 | authorization: false\n[info] non-blocking-question (Q-1) — Q-1 is open and non-blocking\n",
      "digests": {
        "contract_canonical": "sha256:d56d0d80a5cdbac696101fc98d3d709ff2fbaa62204406531726912d640b2702",
        "readiness_canonical": "sha256:52fe6f129ea588e1bc81cf5acddbc9d161df4213ee70a24a58b63f2b81c73042",
        "render_contract": "sha256:cf2ed55ee9415be6e17ea5d7fc4fc68b8b99342f11c67acee33e64a93149a761",
        "render_readiness": "sha256:75b70e8a5646e162e3a2442fdbf3417988c1f4df05d3948686614dc79e0408cb"
      }
    },
    {
      "name": "blocking-question-ready-claim",
      "path": "fixtures/blocking-question-ready-claim.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9002\",\"title\":\"Retention export\",\"status\":\"ready\",\"path\":\"fixtures/blocking-question-ready-claim.md\",\"digest\":\"sha256:4c165008a35895d879b8aef2c722367ae16300f7fd8f3043265300c3a1adec96\"},\"profile\":{\"name\":\"feature\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"User Outcome\",\"text\":\"Exports can be downloaded.\"},\"scope\":{\"present\":true,\"text\":\"- The export MUST include the period.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"The export downloads successfully.\",\"text_digest\":\"sha256:70947bf8a75885c4728efd907a76f3c1a7791af5862fbb7b5b94535134a245a9\",\"source\":{\"line\":16}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The export MUST include the period.\",\"text_digest\":\"sha256:0d937a89eef7bf2d02c976c6ad7398be6446a47a6086903da69624f0e435cec6\",\"source\":{\"path\":\"fixtures/blocking-question-ready-claim.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"ready\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}}],\"questions\":[{\"id\":\"Q-1\",\"text\":\"Which retention term applies to deleted accounts?\",\"blocking\":true,\"depends_on\":[],\"source\":{\"line\":19}}],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:9e9de62db87ef1e94e1964d2ac894dbc48cbdfa881cac0422146a5a8174ceb43\",\"spec\":{\"id\":\"SPEC-9002\",\"status\":\"ready\",\"digest\":\"sha256:4c165008a35895d879b8aef2c722367ae16300f7fd8f3043265300c3a1adec96\",\"path\":\"fixtures/blocking-question-ready-claim.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"blocking-question\",\"message\":\"Q-1 is an unresolved blocking question\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"status-ready-unmet\",\"message\":\"spec claims status: ready but readiness is not ready\"}],\"blocking_questions\":[\"Q-1\"],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":true,\"depends_on\":[]}],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9002 — Retention export\nstatus: ready | profile: feature | digest: sha256:4c165008a35895d879b8aef2c722367ae16300f7fd8f3043265300c3a1adec96\ncriteria: 1 | obligations: 1 | questions: 1 | accepted risks: 0\nAC-1: The export downloads successfully.\nOB-1 [MUST]: The export MUST include the period.\nQ-1 [blocking]: Which retention term applies to deleted accounts?\n",
      "render_readiness": "SpecReadiness SPEC-9002: BLOCKED\nprofile: feature | digest: sha256:4c165008a35895d879b8aef2c722367ae16300f7fd8f3043265300c3a1adec96 | authorization: false\n[blocked] blocking-question (Q-1) — Q-1 is an unresolved blocking question\n[blocked] status-ready-unmet — spec claims status: ready but readiness is not ready\n",
      "digests": {
        "contract_canonical": "sha256:9e9de62db87ef1e94e1964d2ac894dbc48cbdfa881cac0422146a5a8174ceb43",
        "readiness_canonical": "sha256:1ddfcf882739281d5ca4d2b2463e78343d70f2eaaddf5c95741af2c34a6ecfa7",
        "render_contract": "sha256:ca5e79b1a14a86533ae7411249030bfab9c3b86010fb79387275e771ca1e4807",
        "render_readiness": "sha256:99bbbabeb4a2d2229479d55729238d6a49ac56faef6f26a16201abe212ac111e"
      }
    },
    {
      "name": "question-cycle",
      "path": "fixtures/question-cycle.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9003\",\"title\":\"Caching layer\",\"status\":\"draft\",\"path\":\"fixtures/question-cycle.md\",\"digest\":\"sha256:08970a2a60be58f93e0ce1d4cf07067e2118e3e6069ebc27d7bc42332bc56903\"},\"profile\":{\"name\":\"feature\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"User Outcome\",\"text\":\"Reads get faster.\"},\"scope\":{\"present\":true,\"text\":\"- The cache MUST be optional.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Disabling the cache keeps reads correct.\",\"text_digest\":\"sha256:3a76480596e2593b0ea10b90d4af9d95a34cd614de4566c02c3a998e3b8a2ffa\",\"source\":{\"line\":16}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The cache MUST be optional.\",\"text_digest\":\"sha256:94b667ff1ccbd5eb2086aadb064809f8501631983c664b7df2cf507ac33da69e\",\"source\":{\"path\":\"fixtures/question-cycle.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}}],\"questions\":[{\"id\":\"Q-1\",\"text\":\"Should we cache summaries?\",\"blocking\":true,\"depends_on\":[\"Q-2\"],\"source\":{\"line\":19}},{\"id\":\"Q-2\",\"text\":\"Is the cache bounded?\",\"blocking\":true,\"depends_on\":[\"Q-1\"],\"source\":{\"line\":20}}],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:4f1774ed89c735db2a016aa24eeffade942e2ae2ec93501afcbd5f22b7a79c87\",\"spec\":{\"id\":\"SPEC-9003\",\"status\":\"draft\",\"digest\":\"sha256:08970a2a60be58f93e0ce1d4cf07067e2118e3e6069ebc27d7bc42332bc56903\",\"path\":\"fixtures/question-cycle.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"blocking-question\",\"message\":\"Q-1 is an unresolved blocking question\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"blocking-question\",\"message\":\"Q-2 is an unresolved blocking question\",\"ref\":\"Q-2\"},{\"level\":\"blocked\",\"code\":\"question-cycle\",\"message\":\"question dependency cycle: Q-1 -> Q-2 -> Q-1\"}],\"blocking_questions\":[\"Q-1\",\"Q-2\"],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":true,\"depends_on\":[\"Q-2\"]},{\"id\":\"Q-2\",\"blocking\":true,\"depends_on\":[\"Q-1\"]}],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9003 — Caching layer\nstatus: draft | profile: feature | digest: sha256:08970a2a60be58f93e0ce1d4cf07067e2118e3e6069ebc27d7bc42332bc56903\ncriteria: 1 | obligations: 1 | questions: 2 | accepted risks: 0\nAC-1: Disabling the cache keeps reads correct.\nOB-1 [MUST]: The cache MUST be optional.\nQ-1 [blocking] depends on Q-2: Should we cache summaries?\nQ-2 [blocking] depends on Q-1: Is the cache bounded?\n",
      "render_readiness": "SpecReadiness SPEC-9003: BLOCKED\nprofile: feature | digest: sha256:08970a2a60be58f93e0ce1d4cf07067e2118e3e6069ebc27d7bc42332bc56903 | authorization: false\n[blocked] blocking-question (Q-1) — Q-1 is an unresolved blocking question\n[blocked] blocking-question (Q-2) — Q-2 is an unresolved blocking question\n[blocked] question-cycle — question dependency cycle: Q-1 -> Q-2 -> Q-1\n",
      "digests": {
        "contract_canonical": "sha256:4f1774ed89c735db2a016aa24eeffade942e2ae2ec93501afcbd5f22b7a79c87",
        "readiness_canonical": "sha256:c23ebdda0df6faa4fc974b685b93fe44b3b9ba16b0162f5e6e0813a4004d2774",
        "render_contract": "sha256:60c22fd4bb7eb581421a7753bac5d9d18149e2677ecb597e7eef1fcd4d3caeb0",
        "render_readiness": "sha256:7a05b8b10141a8a7a3af0036953839fe6238232110c7ce730e7b3ce37ba0c31a"
      }
    },
    {
      "name": "unknown-question-dependency",
      "path": "fixtures/unknown-question-dependency.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9004\",\"title\":\"Unknown dependency\",\"status\":\"draft\",\"path\":\"fixtures/unknown-question-dependency.md\",\"digest\":\"sha256:a4d811f3d640162c4222b5df9b0ce39405042c3b4da14754ec42aca2c110e969\"},\"profile\":{\"name\":\"feature\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"User Outcome\",\"text\":\"A user can retry a failed export.\"},\"scope\":{\"present\":true,\"text\":\"- The retry MUST reuse the same input.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Retry uses the original input.\",\"text_digest\":\"sha256:34a3535f160ac244c757cec9555516144095351d0f06e3689c6be2d0f9da6f49\",\"source\":{\"line\":16}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The retry MUST reuse the same input.\",\"text_digest\":\"sha256:4380abe76dae35e285cc01e6f9afe1f566f865987186ff3c18336bbc1e63bbdd\",\"source\":{\"path\":\"fixtures/unknown-question-dependency.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}}],\"questions\":[{\"id\":\"Q-1\",\"text\":\"Is retry budget bounded?\",\"blocking\":true,\"depends_on\":[\"Q-9\"],\"source\":{\"line\":19}}],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:e5986a54f953542defe13e142bcc2034b5463bd1c79a69d7d8792d2ada94608f\",\"spec\":{\"id\":\"SPEC-9004\",\"status\":\"draft\",\"digest\":\"sha256:a4d811f3d640162c4222b5df9b0ce39405042c3b4da14754ec42aca2c110e969\",\"path\":\"fixtures/unknown-question-dependency.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"blocking-question\",\"message\":\"Q-1 is an unresolved blocking question\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"question-dependency-unknown\",\"message\":\"Q-1 depends on unknown question Q-9\",\"ref\":\"Q-1\"}],\"blocking_questions\":[\"Q-1\"],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":true,\"depends_on\":[\"Q-9\"]}],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9004 — Unknown dependency\nstatus: draft | profile: feature | digest: sha256:a4d811f3d640162c4222b5df9b0ce39405042c3b4da14754ec42aca2c110e969\ncriteria: 1 | obligations: 1 | questions: 1 | accepted risks: 0\nAC-1: Retry uses the original input.\nOB-1 [MUST]: The retry MUST reuse the same input.\nQ-1 [blocking] depends on Q-9: Is retry budget bounded?\n",
      "render_readiness": "SpecReadiness SPEC-9004: BLOCKED\nprofile: feature | digest: sha256:a4d811f3d640162c4222b5df9b0ce39405042c3b4da14754ec42aca2c110e969 | authorization: false\n[blocked] blocking-question (Q-1) — Q-1 is an unresolved blocking question\n[blocked] question-dependency-unknown (Q-1) — Q-1 depends on unknown question Q-9\n",
      "digests": {
        "contract_canonical": "sha256:e5986a54f953542defe13e142bcc2034b5463bd1c79a69d7d8792d2ada94608f",
        "readiness_canonical": "sha256:640cdb8a1d1d1a3c21eaad79cad18bd45cc1f5c625942f7c9593f5bf1f322897",
        "render_contract": "sha256:148057ff7a6aad0251ab1a01334d3ec94b470c164065de2bede21740dafcce83",
        "render_readiness": "sha256:78a0c36c145702fce5ec30a0d8c3fca3d2e119eee57c8201f81beaddf894f9d7"
      }
    },
    {
      "name": "risk-missing-owner-scope",
      "path": "fixtures/risk-missing-owner-scope.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9005\",\"title\":\"Table migration\",\"status\":\"draft\",\"path\":\"fixtures/risk-missing-owner-scope.md\",\"digest\":\"sha256:3417b2af1b2f62d19f99b0c2f93534605da62b2255d90a2c49b7c82b3bf3626e\"},\"profile\":{\"name\":\"data-migration\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"User Outcome\",\"text\":\"Old rows are available in the new table.\"},\"scope\":{\"present\":true,\"text\":\"- The backfill MUST preserve row ids.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":true,\"text\":\"Orders are keyed by order_id; backfill runs in bounded batches.\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Row ids match before and after backfill.\",\"text_digest\":\"sha256:085069c37f66df5752729794f000e17cff8ac0aa3d93778bba0c38b3b64f78b9\",\"source\":{\"line\":19}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The backfill MUST preserve row ids.\",\"text_digest\":\"sha256:116341f73e04d8cd201f92d38897d8f4c0431c647b9adb9ef38c62602e7ff8d1\",\"source\":{\"path\":\"fixtures/risk-missing-owner-scope.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"data-migration\"},\"verification\":{\"criteria\":[]}}],\"questions\":[],\"accepted_risks\":[{\"id\":\"R-1\",\"statement\":\"Backfill may briefly raise database load\",\"owner\":\"@ops\",\"scope\":null,\"source\":{\"line\":22}},{\"id\":\"R-2\",\"statement\":\"Rollback window is short\",\"owner\":null,\"scope\":\"staging rollout\",\"source\":{\"line\":23}}],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaf8dc1c88fcd4e0c5b8dd5cc9b7e586e48a3b6d8597199229911837db65a052\",\"spec\":{\"id\":\"SPEC-9005\",\"status\":\"draft\",\"digest\":\"sha256:3417b2af1b2f62d19f99b0c2f93534605da62b2255d90a2c49b7c82b3bf3626e\",\"path\":\"fixtures/risk-missing-owner-scope.md\"},\"profile\":\"data-migration\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"risk-missing-scope\",\"message\":\"R-1 has no accepted-risk scope\",\"ref\":\"R-1\"},{\"level\":\"blocked\",\"code\":\"risk-missing-owner\",\"message\":\"R-2 has no accepted-risk owner\",\"ref\":\"R-2\"}],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[{\"id\":\"R-1\",\"owner\":\"@ops\",\"scope\":null},{\"id\":\"R-2\",\"owner\":null,\"scope\":\"staging rollout\"}],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9005 — Table migration\nstatus: draft | profile: data-migration | digest: sha256:3417b2af1b2f62d19f99b0c2f93534605da62b2255d90a2c49b7c82b3bf3626e\ncriteria: 1 | obligations: 1 | questions: 0 | accepted risks: 2\nAC-1: Row ids match before and after backfill.\nOB-1 [MUST]: The backfill MUST preserve row ids.\nR-1 accepted risk: owner @ops scope (missing)\nR-2 accepted risk: owner (missing) scope staging rollout\n",
      "render_readiness": "SpecReadiness SPEC-9005: BLOCKED\nprofile: data-migration | digest: sha256:3417b2af1b2f62d19f99b0c2f93534605da62b2255d90a2c49b7c82b3bf3626e | authorization: false\n[blocked] risk-missing-scope (R-1) — R-1 has no accepted-risk scope\n[blocked] risk-missing-owner (R-2) — R-2 has no accepted-risk owner\n",
      "digests": {
        "contract_canonical": "sha256:aaf8dc1c88fcd4e0c5b8dd5cc9b7e586e48a3b6d8597199229911837db65a052",
        "readiness_canonical": "sha256:feebbf3a3eeb0b9713d9684224be654394a635e76d152a0f3c72c0fca3c10288",
        "render_contract": "sha256:262f177e82a9d2b64178872c6aba64bf9d40d0ba524b54c4540c879e7f91e46a",
        "render_readiness": "sha256:47a1781ca685fde8f7e1239a65dac358b7d77dbc4d57aa8a736af4e7215abd7e"
      }
    },
    {
      "name": "trivial-minimal",
      "path": "fixtures/trivial-minimal.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9006\",\"title\":\"Fix typo\",\"status\":\"draft\",\"path\":\"fixtures/trivial-minimal.md\",\"digest\":\"sha256:d569843224a64cf7ee012a01fff0b37c426350d075719deb7d6acd68be9888ab\"},\"profile\":{\"name\":\"trivial\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Correct a misspelled label.\"},\"scope\":{\"present\":true,\"text\":\"- Rename the label in one component.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"The rendered label has the correct spelling.\",\"text_digest\":\"sha256:2cd154aabf6ea06513306719e4b7397e1e06f80c63b5db372f59a82a62cb5a2c\",\"source\":{\"line\":16}}],\"obligations\":[],\"questions\":[],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:9a5238072be51fd3817e5418b49196eb33bad6b20faa7e8cac210f3d5828d45d\",\"spec\":{\"id\":\"SPEC-9006\",\"status\":\"draft\",\"digest\":\"sha256:d569843224a64cf7ee012a01fff0b37c426350d075719deb7d6acd68be9888ab\",\"path\":\"fixtures/trivial-minimal.md\"},\"profile\":\"trivial\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9006 — Fix typo\nstatus: draft | profile: trivial | digest: sha256:d569843224a64cf7ee012a01fff0b37c426350d075719deb7d6acd68be9888ab\ncriteria: 1 | obligations: 0 | questions: 0 | accepted risks: 0\nAC-1: The rendered label has the correct spelling.\n",
      "render_readiness": "SpecReadiness SPEC-9006: READY\nprofile: trivial | digest: sha256:d569843224a64cf7ee012a01fff0b37c426350d075719deb7d6acd68be9888ab | authorization: false\nno findings\n",
      "digests": {
        "contract_canonical": "sha256:9a5238072be51fd3817e5418b49196eb33bad6b20faa7e8cac210f3d5828d45d",
        "readiness_canonical": "sha256:2a11cab9189a2c4323d630e572394156ba08ccbdcad3078214a4c01fbf8e7124",
        "render_contract": "sha256:f7c2378b92044e5043a6f8ee298eb3020c09da51eb18cc6b6e745bd0a31bb3ff",
        "render_readiness": "sha256:7db2add035d3751296cf54652c961d4e2c527af8ae5214ad94370dc03ca086e9"
      }
    },
    {
      "name": "spike-without-question",
      "path": "fixtures/spike-without-question.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9007\",\"title\":\"Cache spike\",\"status\":\"draft\",\"path\":\"fixtures/spike-without-question.md\",\"digest\":\"sha256:2149f0d0531c8509f82ff614d5742b073da59c83cd7e9252681827d80b31e031\"},\"profile\":{\"name\":\"spike\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Learn whether a cache is worth building.\"},\"scope\":{\"present\":true,\"text\":\"- A prototype MAY be deleted after the spike.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Findings are recorded in the decision record.\",\"text_digest\":\"sha256:20dfeb1ae62719a39f3435b1bac647aaabd2ac985ac5e03eb7b6de07d7002b40\",\"source\":{\"line\":16}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MAY\",\"quote\":\"A prototype MAY be deleted after the spike.\",\"text_digest\":\"sha256:2cd88c8744afd277af4cc9324ebcc6e4266f0dc642d34a089e8edc939abdaaef\",\"source\":{\"path\":\"fixtures/spike-without-question.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"spike\"},\"verification\":{\"criteria\":[]}}],\"questions\":[],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:eb4410906447316b0247799ede2b363d820900011ba2a5b464febf0c448513e2\",\"spec\":{\"id\":\"SPEC-9007\",\"status\":\"draft\",\"digest\":\"sha256:2149f0d0531c8509f82ff614d5742b073da59c83cd7e9252681827d80b31e031\",\"path\":\"fixtures/spike-without-question.md\"},\"profile\":\"spike\",\"status\":\"incomplete\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"spike-question-missing\",\"message\":\"spike profile needs at least one recorded question\"}],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9007 — Cache spike\nstatus: draft | profile: spike | digest: sha256:2149f0d0531c8509f82ff614d5742b073da59c83cd7e9252681827d80b31e031\ncriteria: 1 | obligations: 1 | questions: 0 | accepted risks: 0\nAC-1: Findings are recorded in the decision record.\nOB-1 [MAY]: A prototype MAY be deleted after the spike.\n",
      "render_readiness": "SpecReadiness SPEC-9007: INCOMPLETE\nprofile: spike | digest: sha256:2149f0d0531c8509f82ff614d5742b073da59c83cd7e9252681827d80b31e031 | authorization: false\n[incomplete] spike-question-missing — spike profile needs at least one recorded question\n",
      "digests": {
        "contract_canonical": "sha256:eb4410906447316b0247799ede2b363d820900011ba2a5b464febf0c448513e2",
        "readiness_canonical": "sha256:3e790d8d9cbc49387069839ecc5afd8e6c537d82eb2ca962f28b925c108edf43",
        "render_contract": "sha256:493dc6e14130a89a473591ffd0d3cdc02d025a2029891b6ebb7e381abd945d07",
        "render_readiness": "sha256:eab87c9aa8c6c61b28f5d31796fa51323101bde0022f2d5b754cf0e01e4c593f"
      }
    },
    {
      "name": "data-migration-without-data",
      "path": "fixtures/data-migration-without-data.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9008\",\"title\":\"Backfill\",\"status\":\"draft\",\"path\":\"fixtures/data-migration-without-data.md\",\"digest\":\"sha256:37d990184373fcd53fb5c33269b705a9e20769b4fefa17d456b0c6974b189da1\"},\"profile\":{\"name\":\"data-migration\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Move old records.\"},\"scope\":{\"present\":true,\"text\":\"- The backfill MUST preserve ids.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Every record has the same id.\",\"text_digest\":\"sha256:57a451dae7c19dd2ae73f67a18900cbed65d34a6637e570287a8ceced6fd9407\",\"source\":{\"line\":16}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The backfill MUST preserve ids.\",\"text_digest\":\"sha256:d05ada5643b1cf63225d5c4d240d02285ff7deff620fb6123237ac7921f8cd00\",\"source\":{\"path\":\"fixtures/data-migration-without-data.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"data-migration\"},\"verification\":{\"criteria\":[]}}],\"questions\":[],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:dc2ac15f0bda3a72987352ea501141897f349094ef2106cc79593389fff6837c\",\"spec\":{\"id\":\"SPEC-9008\",\"status\":\"draft\",\"digest\":\"sha256:37d990184373fcd53fb5c33269b705a9e20769b4fefa17d456b0c6974b189da1\",\"path\":\"fixtures/data-migration-without-data.md\"},\"profile\":\"data-migration\",\"status\":\"incomplete\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"data-section-missing\",\"message\":\"data-migration profile needs a non-empty Data section\"}],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9008 — Backfill\nstatus: draft | profile: data-migration | digest: sha256:37d990184373fcd53fb5c33269b705a9e20769b4fefa17d456b0c6974b189da1\ncriteria: 1 | obligations: 1 | questions: 0 | accepted risks: 0\nAC-1: Every record has the same id.\nOB-1 [MUST]: The backfill MUST preserve ids.\n",
      "render_readiness": "SpecReadiness SPEC-9008: INCOMPLETE\nprofile: data-migration | digest: sha256:37d990184373fcd53fb5c33269b705a9e20769b4fefa17d456b0c6974b189da1 | authorization: false\n[incomplete] data-section-missing — data-migration profile needs a non-empty Data section\n",
      "digests": {
        "contract_canonical": "sha256:dc2ac15f0bda3a72987352ea501141897f349094ef2106cc79593389fff6837c",
        "readiness_canonical": "sha256:e6fd40af9f3eae0323877afc26c7921d5da938c69f0c5dddbca6f849a34a8efe",
        "render_contract": "sha256:f363bab126cc0153d3f6f98e01f134094f5249d78cef4068c385741888f20b5a",
        "render_readiness": "sha256:4650c0743c4a92917495c393f95d18728cfd0cc76e30d5c29e6b61bb92c4f636"
      }
    },
    {
      "name": "data-migration-ready",
      "path": "fixtures/data-migration-ready.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9009\",\"title\":\"Backfill with data grain\",\"status\":\"draft\",\"path\":\"fixtures/data-migration-ready.md\",\"digest\":\"sha256:b1c7cf72d84da88f4d9eb70f3f1328da9a606b1d16387fc3fd705d55ee35115d\"},\"profile\":{\"name\":\"data-migration\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Move old records.\"},\"scope\":{\"present\":true,\"text\":\"- The backfill MUST preserve ids.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":true,\"text\":\"Records are keyed by record_id and belong to one tenant.\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Every record has the same id.\",\"text_digest\":\"sha256:57a451dae7c19dd2ae73f67a18900cbed65d34a6637e570287a8ceced6fd9407\",\"source\":{\"line\":19}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The backfill MUST preserve ids.\",\"text_digest\":\"sha256:d05ada5643b1cf63225d5c4d240d02285ff7deff620fb6123237ac7921f8cd00\",\"source\":{\"path\":\"fixtures/data-migration-ready.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"data-migration\"},\"verification\":{\"criteria\":[]}}],\"questions\":[],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:ad1f21174ba13b0edf781b9af939a43f1c2f56406d98ea09eb613420afacf969\",\"spec\":{\"id\":\"SPEC-9009\",\"status\":\"draft\",\"digest\":\"sha256:b1c7cf72d84da88f4d9eb70f3f1328da9a606b1d16387fc3fd705d55ee35115d\",\"path\":\"fixtures/data-migration-ready.md\"},\"profile\":\"data-migration\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9009 — Backfill with data grain\nstatus: draft | profile: data-migration | digest: sha256:b1c7cf72d84da88f4d9eb70f3f1328da9a606b1d16387fc3fd705d55ee35115d\ncriteria: 1 | obligations: 1 | questions: 0 | accepted risks: 0\nAC-1: Every record has the same id.\nOB-1 [MUST]: The backfill MUST preserve ids.\n",
      "render_readiness": "SpecReadiness SPEC-9009: READY\nprofile: data-migration | digest: sha256:b1c7cf72d84da88f4d9eb70f3f1328da9a606b1d16387fc3fd705d55ee35115d | authorization: false\nno findings\n",
      "digests": {
        "contract_canonical": "sha256:ad1f21174ba13b0edf781b9af939a43f1c2f56406d98ea09eb613420afacf969",
        "readiness_canonical": "sha256:c36ef2775dfaa81eee690c1cbb23ac32404289b97100667cb68bb5072f8c7330",
        "render_contract": "sha256:bdb8ce4f2512a03cfdf5409842dacac8801c45c44197d286826c1cf92f758ef4",
        "render_readiness": "sha256:9634ecba0b809e4242fd6137caadefcc61ccd9022f974a39c50669f932680abd"
      }
    },
    {
      "name": "invalid-profile",
      "path": "fixtures/invalid-profile.md",
      "throws": "spec contract: invalid profile \"platform\"; use standard, trivial, bug, feature, refactor, spike, data-migration"
    },
    {
      "name": "wrapped-multi-modality",
      "path": "fixtures/wrapped-multi-modality.md",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9011\",\"title\":\"Wrapped obligations\",\"status\":\"draft\",\"path\":\"fixtures/wrapped-multi-modality.md\",\"digest\":\"sha256:b95b36df41945028bcc0587d789a7750f955c6114bbf1aaf24adb91c816bcb08\"},\"profile\":{\"name\":\"feature\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Keep wrapped intent readable.\"},\"scope\":{\"present\":true,\"text\":\"- The helper **MUST** preserve the\\n  confirmed wording and **MUST NOT** invent\\n  a domain term.\\n- The contract documents the closed modalities (`MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT`, `MAY`) in prose.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Both clauses are preserved.\",\"text_digest\":\"sha256:8891bd7b80ca603ee1e5eac82a4d7e6f0f204caf96a757be8b4c7d1f262bbca1\",\"source\":{\"line\":19}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The helper **MUST** preserve the confirmed wording\",\"text_digest\":\"sha256:aec9f80f7308b9a5db8fb15e2b25bf27d5d4bf79f96011db9d17a326ac15a4f5\",\"source\":{\"path\":\"fixtures/wrapped-multi-modality.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}},{\"id\":\"OB-2\",\"modality\":\"MUST NOT\",\"quote\":\"**MUST NOT** invent a domain term.\",\"text_digest\":\"sha256:30191c774a38cf85057bba1d40853d30392d7456cc79a97ba27c436f4efbef1e\",\"source\":{\"path\":\"fixtures/wrapped-multi-modality.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}}],\"questions\":[],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:eb94fb647f747d57d0d52fb2554abd75c6e858df4aec8150a7bde02b547d465a\",\"spec\":{\"id\":\"SPEC-9011\",\"status\":\"draft\",\"digest\":\"sha256:b95b36df41945028bcc0587d789a7750f955c6114bbf1aaf24adb91c816bcb08\",\"path\":\"fixtures/wrapped-multi-modality.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9011 — Wrapped obligations\nstatus: draft | profile: feature | digest: sha256:b95b36df41945028bcc0587d789a7750f955c6114bbf1aaf24adb91c816bcb08\ncriteria: 1 | obligations: 2 | questions: 0 | accepted risks: 0\nAC-1: Both clauses are preserved.\nOB-1 [MUST]: The helper **MUST** preserve the confirmed wording\nOB-2 [MUST NOT]: **MUST NOT** invent a domain term.\n",
      "render_readiness": "SpecReadiness SPEC-9011: READY\nprofile: feature | digest: sha256:b95b36df41945028bcc0587d789a7750f955c6114bbf1aaf24adb91c816bcb08 | authorization: false\nno findings\n",
      "digests": {
        "contract_canonical": "sha256:eb94fb647f747d57d0d52fb2554abd75c6e858df4aec8150a7bde02b547d465a",
        "readiness_canonical": "sha256:64dddd40cc09eff8dcdea822065a210c8e295b605138dcc71dd1bc307ce28138",
        "render_contract": "sha256:5320e1030ec9604ca1c2e9877f77c768670b7cef43ca4c45cd7eb15923a01959",
        "render_readiness": "sha256:2e0c30d7657538824a7ad92018d924ddb398c7bbe9f8820d5c3019bc7ced20c2"
      }
    }
  ],
  "edge_oracles": [
    {
      "name": "missing-frontmatter",
      "path": "edge/missing-frontmatter.md",
      "text": "# No frontmatter\n\n## Scope\n- The thing MUST work.\n",
      "throws": "spec contract: missing YAML frontmatter"
    },
    {
      "name": "invalid-array-profile",
      "path": "edge/invalid-array-profile.md",
      "text": "---\nid: SPEC-9201\ntitle: Array profile\nstatus: draft\nprofile: [feature, bug]\n---\n# SPEC-9201\n\n## Purpose\nReject array profile.\n\n## Scope\n- The value MUST be rejected.\n\n## Acceptance Criteria\n1. Projection throws.\n",
      "throws": "spec contract: invalid profile [\"feature\",\"bug\"]; use standard, trivial, bug, feature, refactor, spike, data-migration"
    },
    {
      "name": "empty-profile-default",
      "path": "edge/empty-profile-default.md",
      "text": "---\nid: SPEC-9202\ntitle: Empty profile\nstatus: draft\nprofile: \"\"\n---\n# SPEC-9202\n\n## Purpose\nDefault empty profile.\n\n## Scope\n- The default MAY apply.\n\n## Acceptance Criteria\n1. Profile defaults to standard.\n",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9202\",\"title\":\"Empty profile\",\"status\":\"draft\",\"path\":\"edge/empty-profile-default.md\",\"digest\":\"sha256:34b25dc1da487885c1d0e13a06c63abc8cd6a525c8ad8eca34243ced29bc34ab\"},\"profile\":{\"name\":\"standard\",\"declared\":false},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Default empty profile.\"},\"scope\":{\"present\":true,\"text\":\"- The default MAY apply.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Profile defaults to standard.\",\"text_digest\":\"sha256:199ead3730aced5ba8de16ce36cb835093bd33674a88bcbe01e5a3990613f4bf\",\"source\":{\"line\":16}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MAY\",\"quote\":\"The default MAY apply.\",\"text_digest\":\"sha256:464d1c392e41bf1574ab90037f10493abd14013b922249c49f87bd7cf8b780d8\",\"source\":{\"path\":\"edge/empty-profile-default.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"standard\"},\"verification\":{\"criteria\":[]}}],\"questions\":[],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:05a72517f30974fe719cc0d2fa87224afc22ab7ea712021fdb6b510b577112b0\",\"spec\":{\"id\":\"SPEC-9202\",\"status\":\"draft\",\"digest\":\"sha256:34b25dc1da487885c1d0e13a06c63abc8cd6a525c8ad8eca34243ced29bc34ab\",\"path\":\"edge/empty-profile-default.md\"},\"profile\":\"standard\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9202 — Empty profile\nstatus: draft | profile: standard | digest: sha256:34b25dc1da487885c1d0e13a06c63abc8cd6a525c8ad8eca34243ced29bc34ab\ncriteria: 1 | obligations: 1 | questions: 0 | accepted risks: 0\nAC-1: Profile defaults to standard.\nOB-1 [MAY]: The default MAY apply.\n",
      "render_readiness": "SpecReadiness SPEC-9202: READY\nprofile: standard | digest: sha256:34b25dc1da487885c1d0e13a06c63abc8cd6a525c8ad8eca34243ced29bc34ab | authorization: false\nno findings\n",
      "digests": {
        "contract_canonical": "sha256:05a72517f30974fe719cc0d2fa87224afc22ab7ea712021fdb6b510b577112b0",
        "readiness_canonical": "sha256:1f2ef6d1c0c0af50d61dca5f76d3211758cfaccefd399c250d9d9dc84499e61d",
        "render_contract": "sha256:2aaf5487d84b4c5796d5ca0a7c73d9489c26f54df8cb961592783942b9b2a4e6",
        "render_readiness": "sha256:80a100f70ea774a5025b4fc2e025c3d946fbd5e10edb4aa93c986ea99fa56057"
      }
    },
    {
      "name": "crlf-fences",
      "path": "edge/crlf-fences.md",
      "text": "---\r\nid: SPEC-9203\r\ntitle: Fenced CRLF\r\nstatus: draft\r\nprofile: feature\r\n---\r\n# SPEC-9203\r\n\r\n## Purpose\r\nDeliver a fenced example.\r\n\r\n## Scope\r\n- The summary MUST keep fences.\r\n\r\n```md\r\n## Scope\r\n- This MUST NOT be an obligation.\r\n1. Not a criterion.\r\n```\r\n\r\n## Acceptance Criteria\r\n1. Fenced headings are ignored.\r\n2. CRLF lines parse.\r\n\r\n## Open Questions\r\n- [non-blocking] Should fences ignore headings?\r\n",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9203\",\"title\":\"Fenced CRLF\",\"status\":\"draft\",\"path\":\"edge/crlf-fences.md\",\"digest\":\"sha256:4a1d54be5d16582ce9450adf3b5133ad024c280fc9b827ddde6ee6752c95d416\"},\"profile\":{\"name\":\"feature\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Deliver a fenced example.\"},\"scope\":{\"present\":true,\"text\":\"- The summary MUST keep fences.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Fenced headings are ignored.\",\"text_digest\":\"sha256:1b45ac4119aff297a4d9894b800101761d487b086d7272347e46eb6b34e54349\",\"source\":{\"line\":22}},{\"id\":\"AC-2\",\"text\":\"CRLF lines parse.\",\"text_digest\":\"sha256:70c7c615e74dede52dfa04a47981a2fbb29a3b2fbecd171bec3166f1eb0b8018\",\"source\":{\"line\":23}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The summary MUST keep fences.\",\"text_digest\":\"sha256:c6e2ab66c02bafa0e948b0bf2152b13825133647779000442aed495eb0d2ff5d\",\"source\":{\"path\":\"edge/crlf-fences.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}}],\"questions\":[{\"id\":\"Q-1\",\"text\":\"Should fences ignore headings?\",\"blocking\":false,\"depends_on\":[],\"source\":{\"line\":26}}],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:9cb85a45d4176a09bc0467a1defbcdf23c833e2e8314cc58eee66c4a5c3c3805\",\"spec\":{\"id\":\"SPEC-9203\",\"status\":\"draft\",\"digest\":\"sha256:4a1d54be5d16582ce9450adf3b5133ad024c280fc9b827ddde6ee6752c95d416\",\"path\":\"edge/crlf-fences.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[{\"level\":\"info\",\"code\":\"non-blocking-question\",\"message\":\"Q-1 is open and non-blocking\",\"ref\":\"Q-1\"}],\"blocking_questions\":[],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":false,\"depends_on\":[]}],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9203 — Fenced CRLF\nstatus: draft | profile: feature | digest: sha256:4a1d54be5d16582ce9450adf3b5133ad024c280fc9b827ddde6ee6752c95d416\ncriteria: 2 | obligations: 1 | questions: 1 | accepted risks: 0\nAC-1: Fenced headings are ignored.\nAC-2: CRLF lines parse.\nOB-1 [MUST]: The summary MUST keep fences.\nQ-1 [non-blocking]: Should fences ignore headings?\n",
      "render_readiness": "SpecReadiness SPEC-9203: READY\nprofile: feature | digest: sha256:4a1d54be5d16582ce9450adf3b5133ad024c280fc9b827ddde6ee6752c95d416 | authorization: false\n[info] non-blocking-question (Q-1) — Q-1 is open and non-blocking\n",
      "digests": {
        "contract_canonical": "sha256:9cb85a45d4176a09bc0467a1defbcdf23c833e2e8314cc58eee66c4a5c3c3805",
        "readiness_canonical": "sha256:4860708d9f00168a551af6c579b36a508a1e107ae2dfec72405b723ad229127f",
        "render_contract": "sha256:49f408c4002c59f47db6b4d129b1fe07a166d0a5c958602081f42600f14e7232",
        "render_readiness": "sha256:03f1039ce1571e92bb79edfbdac2c963d80db735ac6d706c570c71e9dc525438"
      }
    },
    {
      "name": "self-question-cycle",
      "path": "edge/self-question-cycle.md",
      "text": "---\nid: SPEC-9204\ntitle: Self cycle\nstatus: draft\nprofile: feature\n---\n# SPEC-9204\n\n## Purpose\nDetect self cycle.\n\n## Scope\n- The cache MUST be optional.\n\n## Acceptance Criteria\n1. Self cycles block.\n\n## Open Questions\n- [blocking] Does this depend on itself? (depends on Q-1)\n",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9204\",\"title\":\"Self cycle\",\"status\":\"draft\",\"path\":\"edge/self-question-cycle.md\",\"digest\":\"sha256:3d1c1cc585ad7eab8f9660d2263bdb6012738deb933e9da453fb1c8cec56dc9c\"},\"profile\":{\"name\":\"feature\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Detect self cycle.\"},\"scope\":{\"present\":true,\"text\":\"- The cache MUST be optional.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Self cycles block.\",\"text_digest\":\"sha256:8b75b23236651f80ed645152f4acc6c6a18451289d36f0f4a58dabd4290a7fb9\",\"source\":{\"line\":16}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The cache MUST be optional.\",\"text_digest\":\"sha256:94b667ff1ccbd5eb2086aadb064809f8501631983c664b7df2cf507ac33da69e\",\"source\":{\"path\":\"edge/self-question-cycle.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}}],\"questions\":[{\"id\":\"Q-1\",\"text\":\"Does this depend on itself?\",\"blocking\":true,\"depends_on\":[\"Q-1\"],\"source\":{\"line\":19}}],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:0a6c3a66191b04606fa98e38d53c720250198ae2a64dab5267cfb9f72ca3a7cf\",\"spec\":{\"id\":\"SPEC-9204\",\"status\":\"draft\",\"digest\":\"sha256:3d1c1cc585ad7eab8f9660d2263bdb6012738deb933e9da453fb1c8cec56dc9c\",\"path\":\"edge/self-question-cycle.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"blocking-question\",\"message\":\"Q-1 is an unresolved blocking question\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"question-cycle\",\"message\":\"question dependency cycle: Q-1 -> Q-1\"}],\"blocking_questions\":[\"Q-1\"],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":true,\"depends_on\":[\"Q-1\"]}],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9204 — Self cycle\nstatus: draft | profile: feature | digest: sha256:3d1c1cc585ad7eab8f9660d2263bdb6012738deb933e9da453fb1c8cec56dc9c\ncriteria: 1 | obligations: 1 | questions: 1 | accepted risks: 0\nAC-1: Self cycles block.\nOB-1 [MUST]: The cache MUST be optional.\nQ-1 [blocking] depends on Q-1: Does this depend on itself?\n",
      "render_readiness": "SpecReadiness SPEC-9204: BLOCKED\nprofile: feature | digest: sha256:3d1c1cc585ad7eab8f9660d2263bdb6012738deb933e9da453fb1c8cec56dc9c | authorization: false\n[blocked] blocking-question (Q-1) — Q-1 is an unresolved blocking question\n[blocked] question-cycle — question dependency cycle: Q-1 -> Q-1\n",
      "digests": {
        "contract_canonical": "sha256:0a6c3a66191b04606fa98e38d53c720250198ae2a64dab5267cfb9f72ca3a7cf",
        "readiness_canonical": "sha256:dcc4ec1ed6926c6eb0d46eb316149ab8231f0b2e7e20ff2e29889b6fa19c3c60",
        "render_contract": "sha256:f074137b324c0d7023cd74af98423536134b8eb7c214ae7d08aca13d862616fc",
        "render_readiness": "sha256:1158d2340e6a56186ce2c0838b0de967d8b243e967cf27d96d4097e4c96004cb"
      }
    },
    {
      "name": "three-question-cycle",
      "path": "edge/three-question-cycle.md",
      "text": "---\nid: SPEC-9205\ntitle: Three cycle\nstatus: draft\nprofile: feature\n---\n# SPEC-9205\n\n## Purpose\nDetect three-question cycle.\n\n## Scope\n- The cache MUST be optional.\n\n## Acceptance Criteria\n1. Cycles block.\n\n## Open Questions\n- [blocking] First? (depends on Q-2)\n- [blocking] Second? (depends on Q-3)\n- [blocking] Third? (depends on Q-1)\n",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9205\",\"title\":\"Three cycle\",\"status\":\"draft\",\"path\":\"edge/three-question-cycle.md\",\"digest\":\"sha256:defce6174acdc039a366278af05bf69785ef9b2ba2399aea657b90fdd76bbe22\"},\"profile\":{\"name\":\"feature\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Detect three-question cycle.\"},\"scope\":{\"present\":true,\"text\":\"- The cache MUST be optional.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Cycles block.\",\"text_digest\":\"sha256:036a3fe42f3c604594244ae88e0ba89cc5cb1f1d8984984516bd2b5b52c7acd5\",\"source\":{\"line\":16}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The cache MUST be optional.\",\"text_digest\":\"sha256:94b667ff1ccbd5eb2086aadb064809f8501631983c664b7df2cf507ac33da69e\",\"source\":{\"path\":\"edge/three-question-cycle.md\",\"section\":\"Scope\",\"line\":13},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"feature\"},\"verification\":{\"criteria\":[]}}],\"questions\":[{\"id\":\"Q-1\",\"text\":\"First?\",\"blocking\":true,\"depends_on\":[\"Q-2\"],\"source\":{\"line\":19}},{\"id\":\"Q-2\",\"text\":\"Second?\",\"blocking\":true,\"depends_on\":[\"Q-3\"],\"source\":{\"line\":20}},{\"id\":\"Q-3\",\"text\":\"Third?\",\"blocking\":true,\"depends_on\":[\"Q-1\"],\"source\":{\"line\":21}}],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:a68e2999095737ff03e6cfd786492019692e8cf5fafe2f659ef145779c4468ed\",\"spec\":{\"id\":\"SPEC-9205\",\"status\":\"draft\",\"digest\":\"sha256:defce6174acdc039a366278af05bf69785ef9b2ba2399aea657b90fdd76bbe22\",\"path\":\"edge/three-question-cycle.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"blocking-question\",\"message\":\"Q-1 is an unresolved blocking question\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"blocking-question\",\"message\":\"Q-2 is an unresolved blocking question\",\"ref\":\"Q-2\"},{\"level\":\"blocked\",\"code\":\"blocking-question\",\"message\":\"Q-3 is an unresolved blocking question\",\"ref\":\"Q-3\"},{\"level\":\"blocked\",\"code\":\"question-cycle\",\"message\":\"question dependency cycle: Q-1 -> Q-2 -> Q-3 -> Q-1\"}],\"blocking_questions\":[\"Q-1\",\"Q-2\",\"Q-3\"],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":true,\"depends_on\":[\"Q-2\"]},{\"id\":\"Q-2\",\"blocking\":true,\"depends_on\":[\"Q-3\"]},{\"id\":\"Q-3\",\"blocking\":true,\"depends_on\":[\"Q-1\"]}],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9205 — Three cycle\nstatus: draft | profile: feature | digest: sha256:defce6174acdc039a366278af05bf69785ef9b2ba2399aea657b90fdd76bbe22\ncriteria: 1 | obligations: 1 | questions: 3 | accepted risks: 0\nAC-1: Cycles block.\nOB-1 [MUST]: The cache MUST be optional.\nQ-1 [blocking] depends on Q-2: First?\nQ-2 [blocking] depends on Q-3: Second?\nQ-3 [blocking] depends on Q-1: Third?\n",
      "render_readiness": "SpecReadiness SPEC-9205: BLOCKED\nprofile: feature | digest: sha256:defce6174acdc039a366278af05bf69785ef9b2ba2399aea657b90fdd76bbe22 | authorization: false\n[blocked] blocking-question (Q-1) — Q-1 is an unresolved blocking question\n[blocked] blocking-question (Q-2) — Q-2 is an unresolved blocking question\n[blocked] blocking-question (Q-3) — Q-3 is an unresolved blocking question\n[blocked] question-cycle — question dependency cycle: Q-1 -> Q-2 -> Q-3 -> Q-1\n",
      "digests": {
        "contract_canonical": "sha256:a68e2999095737ff03e6cfd786492019692e8cf5fafe2f659ef145779c4468ed",
        "readiness_canonical": "sha256:a4a8f9b8187bc555d9c9681d01728baa5b6cc31efcef053515e733018f32aa4a",
        "render_contract": "sha256:e9a81f8a3cd82b47c34f99cef7d3a6b2df529f8f91f066257f12b460d2b205e7",
        "render_readiness": "sha256:68ee37dfb2771c3eb2f76949554bc745cda21ee267fd703638a866fe1b5fbde2"
      }
    },
    {
      "name": "missing-core-sections",
      "path": "edge/missing-core-sections.md",
      "text": "---\nid: SPEC-9100\ntitle: Empty\nstatus: ready\n---\n# SPEC-9100: Empty\n",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9100\",\"title\":\"Empty\",\"status\":\"ready\",\"path\":\"edge/missing-core-sections.md\",\"digest\":\"sha256:cfbe4a9002e4bc74bbca71915f2400877b7c5d8123f5fb4e4033b87fd7e7d264\"},\"profile\":{\"name\":\"standard\",\"declared\":false},\"outcome\":{\"present\":false,\"section\":null,\"text\":\"\"},\"scope\":{\"present\":false,\"text\":\"\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[],\"obligations\":[],\"questions\":[],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:b9815ab8f3d1ebb22da344b451836d35fd3d57219dcf682a56cbf9f26b40dd86\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:cfbe4a9002e4bc74bbca71915f2400877b7c5d8123f5fb4e4033b87fd7e7d264\",\"path\":\"edge/missing-core-sections.md\"},\"profile\":\"standard\",\"status\":\"blocked\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"outcome-missing\",\"message\":\"User Outcome or Purpose is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"scope-missing\",\"message\":\"Scope is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"criteria-missing\",\"message\":\"Acceptance Criteria has no verifiable item\"},{\"level\":\"blocked\",\"code\":\"status-ready-unmet\",\"message\":\"spec claims status: ready but readiness is not ready\"}],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9100 — Empty\nstatus: ready | profile: standard | digest: sha256:cfbe4a9002e4bc74bbca71915f2400877b7c5d8123f5fb4e4033b87fd7e7d264\ncriteria: 0 | obligations: 0 | questions: 0 | accepted risks: 0\n",
      "render_readiness": "SpecReadiness SPEC-9100: BLOCKED\nprofile: standard | digest: sha256:cfbe4a9002e4bc74bbca71915f2400877b7c5d8123f5fb4e4033b87fd7e7d264 | authorization: false\n[incomplete] outcome-missing — User Outcome or Purpose is missing or empty\n[incomplete] scope-missing — Scope is missing or empty\n[incomplete] criteria-missing — Acceptance Criteria has no verifiable item\n[blocked] status-ready-unmet — spec claims status: ready but readiness is not ready\n",
      "digests": {
        "contract_canonical": "sha256:b9815ab8f3d1ebb22da344b451836d35fd3d57219dcf682a56cbf9f26b40dd86",
        "readiness_canonical": "sha256:244212ff38579a034fe4d8405c946efc664b03aa88f3c33016d180ff89badce9",
        "render_contract": "sha256:118c7601deea48e5749da78b4cbc5c7b2304d1dce966b77faca613430813e465",
        "render_readiness": "sha256:76854e81e8715896a943bae5b08324b6c14c97cc5114589b5a4fc3b74ed9115f"
      }
    },
    {
      "name": "default-profile-absent",
      "path": "edge/default-profile-absent.md",
      "text": "---\nid: SPEC-9206\ntitle: Default profile\nstatus: draft\n---\n# SPEC-9206\n\n## Purpose\nDefault profile without declaration.\n\n## Scope\n- The helper MUST stay deterministic.\n\n## Acceptance Criteria\n1. Profile is standard.\n",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9206\",\"title\":\"Default profile\",\"status\":\"draft\",\"path\":\"edge/default-profile-absent.md\",\"digest\":\"sha256:e1b45cd9855da9e4e552cd5711b5102b7a6e6a485952a6e3c1a6db72dd46c2b7\"},\"profile\":{\"name\":\"standard\",\"declared\":false},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Default profile without declaration.\"},\"scope\":{\"present\":true,\"text\":\"- The helper MUST stay deterministic.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Profile is standard.\",\"text_digest\":\"sha256:fdaf733c6e9da9c792eda0ebe16136ff8025ec31b1f268ef982749b5f4e27913\",\"source\":{\"line\":15}}],\"obligations\":[{\"id\":\"OB-1\",\"modality\":\"MUST\",\"quote\":\"The helper MUST stay deterministic.\",\"text_digest\":\"sha256:cc5fd9fbe24f9aa66c74a311cb4dbb69506d87a76e5de939aacd2d026c46348e\",\"source\":{\"path\":\"edge/default-profile-absent.md\",\"section\":\"Scope\",\"line\":12},\"authority\":{\"kind\":\"spec\",\"status\":\"draft\"},\"applicability\":{\"condition\":null,\"profile\":\"standard\"},\"verification\":{\"criteria\":[]}}],\"questions\":[],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:04c13c4281f12971a59b01008af8e7d8623e5b2d2e4ed8ce5628b214c0048dad\",\"spec\":{\"id\":\"SPEC-9206\",\"status\":\"draft\",\"digest\":\"sha256:e1b45cd9855da9e4e552cd5711b5102b7a6e6a485952a6e3c1a6db72dd46c2b7\",\"path\":\"edge/default-profile-absent.md\"},\"profile\":\"standard\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9206 — Default profile\nstatus: draft | profile: standard | digest: sha256:e1b45cd9855da9e4e552cd5711b5102b7a6e6a485952a6e3c1a6db72dd46c2b7\ncriteria: 1 | obligations: 1 | questions: 0 | accepted risks: 0\nAC-1: Profile is standard.\nOB-1 [MUST]: The helper MUST stay deterministic.\n",
      "render_readiness": "SpecReadiness SPEC-9206: READY\nprofile: standard | digest: sha256:e1b45cd9855da9e4e552cd5711b5102b7a6e6a485952a6e3c1a6db72dd46c2b7 | authorization: false\nno findings\n",
      "digests": {
        "contract_canonical": "sha256:04c13c4281f12971a59b01008af8e7d8623e5b2d2e4ed8ce5628b214c0048dad",
        "readiness_canonical": "sha256:4c50eb7d5c1190b2c3ca32ff61ca036d50ad080233f7236367aa76baac76433b",
        "render_contract": "sha256:db7c2689ce713843ab576c5b1d3b843b503bc857117158b3be5ba8de0e420bd6",
        "render_readiness": "sha256:08caf2bdbc02f8eb316820dc0b95b0139fa3e3ec3a2a074177ba3d7fbe4743eb"
      }
    },
    {
      "name": "default-path-trivial",
      "path": null,
      "text": "---\nid: SPEC-9207\ntitle: Default path\nstatus: draft\nprofile: trivial\n---\n# SPEC-9207\n\n## Purpose\nDefault path.\n\n## Scope\n- Rename the label.\n\n## Acceptance Criteria\n1. Label renamed.\n",
      "contract_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-contract\",\"version\":\"1.0.0\"},\"spec\":{\"id\":\"SPEC-9207\",\"title\":\"Default path\",\"status\":\"draft\",\"path\":\"spec\",\"digest\":\"sha256:306a98f192eb9ff7f6251defecc5925c698aa6372c8a17512cfb0330cfadb231\"},\"profile\":{\"name\":\"trivial\",\"declared\":true},\"outcome\":{\"present\":true,\"section\":\"Purpose\",\"text\":\"Default path.\"},\"scope\":{\"present\":true,\"text\":\"- Rename the label.\"},\"non_goals\":{\"present\":false,\"text\":\"\"},\"data\":{\"present\":false,\"text\":\"\"},\"criteria\":[{\"id\":\"AC-1\",\"text\":\"Label renamed.\",\"text_digest\":\"sha256:020fbb628d14e4517d5251cc18a3e4df838f09a7f992b2be6d1bb42f8bdd2b61\",\"source\":{\"line\":16}}],\"obligations\":[],\"questions\":[],\"accepted_risks\":[],\"dependencies\":{\"depends_on\":[],\"blocks\":[]},\"source_docs\":[],\"related_decisions\":[]}",
      "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:958ad0308b8f1be66f9b3179d22373d238e52586f61585c3ae5a700504dc1d5e\",\"spec\":{\"id\":\"SPEC-9207\",\"status\":\"draft\",\"digest\":\"sha256:306a98f192eb9ff7f6251defecc5925c698aa6372c8a17512cfb0330cfadb231\",\"path\":\"spec\"},\"profile\":\"trivial\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
      "render_contract": "SpecContract SPEC-9207 — Default path\nstatus: draft | profile: trivial | digest: sha256:306a98f192eb9ff7f6251defecc5925c698aa6372c8a17512cfb0330cfadb231\ncriteria: 1 | obligations: 0 | questions: 0 | accepted risks: 0\nAC-1: Label renamed.\n",
      "render_readiness": "SpecReadiness SPEC-9207: READY\nprofile: trivial | digest: sha256:306a98f192eb9ff7f6251defecc5925c698aa6372c8a17512cfb0330cfadb231 | authorization: false\nno findings\n",
      "digests": {
        "contract_canonical": "sha256:958ad0308b8f1be66f9b3179d22373d238e52586f61585c3ae5a700504dc1d5e",
        "readiness_canonical": "sha256:ccf3e87a4dcff97d1fe1859a57c9533c33d12a9fb80b7284ff0c853adea163c7",
        "render_contract": "sha256:7713801cd566484881d1690ad6d76cbd57649b20e8e1baa8af9a1a40e5106ec0",
        "render_readiness": "sha256:bc2a916cf77b9ac0d188ddcdcfb04e61f7ae2bc07926c013fa85c105b3fda581"
      }
    }
  ],
  "error_oracles": [
    {
      "name": "evaluate-empty-object",
      "fn": "evaluate",
      "arg": {},
      "throws": "spec readiness requires a versioned spec contract"
    },
    {
      "name": "evaluate-unversioned",
      "fn": "evaluate",
      "arg": {
        "schema_version": "0.9.0"
      },
      "throws": "spec readiness requires a versioned spec contract"
    },
    {
      "name": "render-contract-empty-object",
      "fn": "renderContract",
      "arg": {},
      "throws": "spec readiness requires a versioned spec contract"
    },
    {
      "name": "render-contract-unversioned",
      "fn": "renderContract",
      "arg": {
        "schema_version": "0.9.0"
      },
      "throws": "spec readiness requires a versioned spec contract"
    },
    {
      "name": "render-readiness-empty-object",
      "fn": "renderReadiness",
      "arg": {},
      "throws": "renderSpecReadiness requires a versioned readiness report"
    },
    {
      "name": "render-readiness-unversioned",
      "fn": "renderReadiness",
      "arg": {
        "schema_version": "0.9.0"
      },
      "throws": "renderSpecReadiness requires a versioned readiness report"
    }
  ],
  "minimal_oracle": {
    "name": "minimal-versioned-contract",
    "input": {
      "schema_version": "1.0.0"
    },
    "readiness_json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:1165016720040bba94987116a5ec80bbdf53c71ce9d121cdfe0ade307ad23fe5\",\"spec\":{\"id\":null,\"status\":null,\"digest\":null,\"path\":null},\"profile\":\"standard\",\"status\":\"incomplete\",\"findings\":[{\"level\":\"incomplete\",\"code\":\"spec-id-missing\",\"message\":\"spec id is missing\"},{\"level\":\"incomplete\",\"code\":\"outcome-missing\",\"message\":\"User Outcome or Purpose is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"scope-missing\",\"message\":\"Scope is missing or empty\"},{\"level\":\"incomplete\",\"code\":\"criteria-missing\",\"message\":\"Acceptance Criteria has no verifiable item\"}],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false}",
    "render_readiness": "SpecReadiness (no id): INCOMPLETE\nprofile: standard | digest: unknown | authorization: false\n[incomplete] spec-id-missing — spec id is missing\n[incomplete] outcome-missing — User Outcome or Purpose is missing or empty\n[incomplete] scope-missing — Scope is missing or empty\n[incomplete] criteria-missing — Acceptance Criteria has no verifiable item\n",
    "digests": {
      "readiness_canonical": "sha256:0885d199ed8f4961276d1ac61c0a96fede770b4124652df42bbd76bf247f56c9",
      "render_readiness": "sha256:7c6b5228b3bd77dcda7cd2e2fa0cbad02e097dcfe2a3fe1eb28cf198f5f19854"
    }
  }
}

const EXPORT_NAMES = [
  "SPEC_CONTRACT_SCHEMA_VERSION",
  "READINESS_SCHEMA_VERSION",
  "CONTRACT_PRODUCER",
  "READINESS_PRODUCER",
  "PROFILES",
  "DEFAULT_PROFILE",
  "MODALITIES",
  "projectSpecContract",
  "evaluateSpecReadiness",
  "renderSpecContract",
  "renderSpecReadiness",
]

const FROZEN_HASHES = {
  "scripts/lib/fixtures/spec-contracts.json":
    "b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2",
  "scripts/lib/spec-contract.test.mjs":
    "84688545e6ca278b98c071b50569a584a56012f7b344e1914dc1cdec371c7091",
  "scripts/lib/implementation-contract.mjs":
    "889ed010f8141b6de4f76aee84dc9695f02cb06d38c42c4bf5a2b94f494c35e8",
  "scripts/lib/decision-frontier.mjs":
    "83b72b77bf337dffb09d79fd8a7310229e535b4333709330691b7a1a4af93275",
  "scripts/spec-contract.mjs":
    "2f1c54b5dc419297c6e66aa85ae70ed6c9d25281895cc1a3db4fd229690ea82a",
  "src/kernel/contracts/markdown.ts":
    "517e46d1413ed1c976a11e6d6993933085569438c8e6be0e30c4438b88eb22e1",
  "src/capabilities/evidence/contract.ts":
    "ea228740ade4d3716c236c6f2162bfa0000eff5e60da3de4c9d90359e2654409",
  "scripts/lib/evidence-contract.mjs":
    "871f49fb80ffffad745e0dd8c914c7363af0765e246f74c29203c664be83c3dc",
}

const sha256Text = (text) =>
  `sha256:${createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")}`
const digestOf = (value) => sha256Text(canonical(value))
const sha256File = (path) => createHash("sha256").update(readFileSync(path)).digest("hex")
const stripComments = (source) =>
  source
    .split("\n")
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n")

function observe(text, path) {
  const contract = path === null
    ? wrapper.projectSpecContract(text)
    : wrapper.projectSpecContract(text, { path })
  const readiness = wrapper.evaluateSpecReadiness(contract)
  const renderContract = wrapper.renderSpecContract(contract)
  const renderReadiness = wrapper.renderSpecReadiness(readiness)
  return {
    contract_json: JSON.stringify(contract),
    readiness_json: JSON.stringify(readiness),
    render_contract: renderContract,
    render_readiness: renderReadiness,
    digests: {
      contract_canonical: digestOf(contract),
      readiness_canonical: digestOf(readiness),
      render_contract: sha256Text(renderContract),
      render_readiness: sha256Text(renderReadiness),
    },
  }
}

function assertOracleMatches(expected, actual) {
  const drift = []
  if (actual.contract_json !== expected.contract_json) drift.push("contract_json")
  if (actual.readiness_json !== expected.readiness_json) drift.push("readiness_json")
  if (actual.render_contract !== expected.render_contract) drift.push("render_contract")
  if (actual.render_readiness !== expected.render_readiness) drift.push("render_readiness")
  for (const key of [
    "contract_canonical",
    "readiness_canonical",
    "render_contract",
    "render_readiness",
  ]) {
    if (actual.digests[key] !== expected.digests[key]) drift.push(`digests.${key}`)
  }
  if (drift.length > 0) {
    throw new Error(`oracle drift for ${expected.name}: ${drift.join(", ")}`)
  }
}

function messageOf(fn) {
  try {
    fn()
    return null
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

function fixture() {
  return JSON.parse(readFileSync(join(repo, "scripts/lib/fixtures/spec-contracts.json"), "utf8"))
}

function revive(value) {
  if (Array.isArray(value)) return value.map(revive)
  if (value !== null && typeof value === "object") {
    if (Object.prototype.hasOwnProperty.call(value, "__set__")) {
      return new Set(revive(value.__set__))
    }
    const out = {}
    for (const [key, item] of Object.entries(value)) out[key] = revive(item)
    return out
  }
  return value
}

test("wrapper is a thin compatibility re-export preserving all 11 exports and runtime identity", () => {
  assert.deepEqual(Object.keys(wrapper).sort(), [...EXPORT_NAMES].sort())
  assert.deepEqual(Object.keys(typed).sort(), [...EXPORT_NAMES].sort())
  for (const name of EXPORT_NAMES) {
    assert.equal(wrapper[name], typed[name], `${name} identity`)
  }
  assert.equal(wrapper.SPEC_CONTRACT_SCHEMA_VERSION, "1.0.0")
  assert.equal(wrapper.READINESS_SCHEMA_VERSION, "1.0.0")
  assert.equal(wrapper.DEFAULT_PROFILE, "standard")
  assert.deepEqual([...wrapper.PROFILES], ["trivial", "bug", "feature", "refactor", "spike", "data-migration"])
  assert.deepEqual([...wrapper.MODALITIES], ["MUST NOT", "MUST", "SHOULD NOT", "SHOULD", "MAY"])
  assert.deepEqual({ ...wrapper.CONTRACT_PRODUCER }, { name: "spec-contract", version: "1.0.0" })
  assert.deepEqual({ ...wrapper.READINESS_PRODUCER }, { name: "spec-readiness", version: "1.0.0" })
  for (const value of [
    wrapper.CONTRACT_PRODUCER,
    wrapper.READINESS_PRODUCER,
    wrapper.PROFILES,
    wrapper.MODALITIES,
  ]) {
    assert.ok(Object.isFrozen(value))
  }

  const wrapperSource = readFileSync(join(repo, "scripts/lib/spec-contract.mjs"), "utf8")
  const code = wrapperSource
    .split("\n")
    .filter((line) => !line.trim().startsWith("//") && line.trim() !== "")
    .join("\n")
  assert.match(
    code,
    /^export \{\n[\s\S]*\n\} from "\.\.\/\.\.\/src\/capabilities\/spec\/contract\.ts"$/,
    "wrapper is one re-export statement with no implementation",
  )
  assert.doesNotMatch(code, /\b(?:import|function|class|const|let|var|async|await|new)\b/)
  assert.doesNotMatch(code, /[=`]|=>/)
  const reexported = [...code.matchAll(/^\s*([A-Za-z0-9_]+),?$/gm)].map((match) => match[1])
  assert.deepEqual(reexported, EXPORT_NAMES)
})

test("frozen fixture, existing test, consumer and parser hashes match the captured baseline", () => {
  for (const [relativePath, expected] of Object.entries(FROZEN_HASHES)) {
    assert.equal(sha256File(join(repo, relativePath)), expected, relativePath)
  }
  const data = fixture()
  assert.equal(data.schema_version, "1.0.0")
  assert.equal(data.cases.length, 11)
  assert.deepEqual(
    data.cases.map((item) => item.name),
    ORACLE.fixture_oracles.map((item) => item.name),
  )
  assert.deepEqual(
    {
      SPEC_CONTRACT_SCHEMA_VERSION: wrapper.SPEC_CONTRACT_SCHEMA_VERSION,
      READINESS_SCHEMA_VERSION: wrapper.READINESS_SCHEMA_VERSION,
      DEFAULT_PROFILE: wrapper.DEFAULT_PROFILE,
      PROFILES: [...wrapper.PROFILES],
      MODALITIES: [...wrapper.MODALITIES],
    },
    ORACLE.constants,
  )
})

test("every frozen fixture case matches the captured pre-extraction contract, readiness, render and digest oracle", () => {
  const data = fixture()
  const byName = new Map(data.cases.map((item) => [item.name, item]))
  for (const expected of ORACLE.fixture_oracles) {
    const item = byName.get(expected.name)
    assert.ok(item, `missing fixture ${expected.name}`)
    if (expected.throws !== undefined) {
      assert.equal(
        messageOf(() => wrapper.projectSpecContract(item.text, { path: expected.path })),
        expected.throws,
        expected.name,
      )
      continue
    }
    const actual = observe(item.text, expected.path)
    assertOracleMatches(expected, actual)
    assert.equal(actual.readiness_json, JSON.stringify(wrapper.evaluateSpecReadiness(
      wrapper.projectSpecContract(item.text, { path: expected.path }),
    )))
  }
})

test("explicit edge inputs match captured oracles: missing frontmatter, array profile, CRLF/fences and cycles", () => {
  const names = ORACLE.edge_oracles.map((item) => item.name)
  for (const required of [
    "missing-frontmatter",
    "invalid-array-profile",
    "crlf-fences",
    "self-question-cycle",
    "three-question-cycle",
    "empty-profile-default",
    "default-profile-absent",
    "default-path-trivial",
  ]) {
    assert.ok(names.includes(required), `edge oracle ${required}`)
  }
  for (const expected of ORACLE.edge_oracles) {
    if (expected.throws !== undefined) {
      assert.equal(
        messageOf(() =>
          expected.path === null
            ? wrapper.projectSpecContract(expected.text)
            : wrapper.projectSpecContract(expected.text, { path: expected.path }),
        ),
        expected.throws,
        expected.name,
      )
      continue
    }
    const actual = observe(expected.text, expected.path)
    assertOracleMatches(expected, actual)
    if (expected.name === "crlf-fences") {
      const contract = JSON.parse(actual.contract_json)
      assert.deepEqual(contract.obligations.map((item) => item.quote), ["The summary MUST keep fences."])
      assert.equal(contract.criteria.length, 2)
      assert.equal(contract.questions.length, 1)
      assert.equal(contract.spec.digest.startsWith("sha256:"), true)
    }
    if (expected.name === "default-path-trivial") {
      assert.equal(JSON.parse(actual.contract_json).spec.path, "spec")
    }
    if (expected.name === "empty-profile-default") {
      const contract = JSON.parse(actual.contract_json)
      assert.equal(contract.profile.name, "standard")
      assert.equal(contract.profile.declared, false)
    }
  }
})

test("unversioned contract/readiness inputs throw the captured messages from every boundary", () => {
  const functions = {
    evaluate: wrapper.evaluateSpecReadiness,
    renderContract: wrapper.renderSpecContract,
    renderReadiness: wrapper.renderSpecReadiness,
  }
  assert.ok(ORACLE.error_oracles.some((item) => item.name === "evaluate-unversioned"))
  assert.ok(ORACLE.error_oracles.some((item) => item.name === "render-contract-unversioned"))
  assert.ok(ORACLE.error_oracles.some((item) => item.name === "render-readiness-unversioned"))
  for (const expected of ORACLE.error_oracles) {
    const fn = functions[expected.fn]
    assert.ok(fn, expected.fn)
    assert.equal(messageOf(() => fn(structuredClone(expected.arg))), expected.throws, expected.name)
  }
  const minimal = ORACLE.minimal_oracle
  const report = wrapper.evaluateSpecReadiness(structuredClone(minimal.input))
  assert.equal(JSON.stringify(report), minimal.readiness_json)
  assert.equal(wrapper.renderSpecReadiness(report), minimal.render_readiness)
  assert.equal(digestOf(report), minimal.digests.readiness_canonical)
  assert.equal(sha256Text(wrapper.renderSpecReadiness(report)), minimal.digests.render_readiness)
})

test("malformed versioned inputs preserve captured base outputs, native TypeError text and evaluation order", () => {
  const functions = {
    evaluate: wrapper.evaluateSpecReadiness,
    renderContract: wrapper.renderSpecContract,
    renderReadiness: wrapper.renderSpecReadiness,
  }
  assert.ok(MALFORMED_ORACLE.length >= 30)
  for (const required of [
    "evaluate-accepted-risks-string",
    "evaluate-accepted-risks-set",
    "evaluate-questions-set-depends",
    "evaluate-questions-number-depends",
    "evaluate-accepted-risks-null-member",
    "render-contract-missing-arrays",
    "render-contract-criteria-string",
    "render-contract-criteria-object-length",
    "render-contract-question-missing-depends",
    "render-contract-question-null-depends",
    "render-contract-question-string-depends",
    "render-contract-risk-null",
    "render-readiness-numeric-status",
    "render-readiness-missing-findings",
    "render-readiness-object-findings",
    "render-readiness-null-finding",
  ]) {
    assert.ok(MALFORMED_ORACLE.some((item) => item.name === required), `malformed oracle ${required}`)
  }
  for (const item of MALFORMED_ORACLE) {
    const fn = functions[item.fn]
    assert.ok(fn, item.fn)
    const input = revive(item.input)
    if (item.expected.throws !== undefined) {
      assert.equal(messageOf(() => fn(input)), item.expected.throws.replace(/^TypeError: /, ""), item.name)
      let thrown = null
      try {
        fn(revive(item.input))
      } catch (error) {
        thrown = error
      }
      assert.equal(thrown?.name, "TypeError", item.name)
    } else if (item.expected.json !== undefined) {
      assert.equal(JSON.stringify(fn(input)), item.expected.json, item.name)
    } else {
      assert.equal(fn(input), item.expected.text, item.name)
    }
  }
})

test("typed owner and wrapper are deterministic and non-mutating with identical outputs", () => {
  const data = fixture()
  const ready = data.cases.find((item) => item.name === "ready-feature")
  const snapshot = ready.text.slice()
  const first = wrapper.projectSpecContract(ready.text, { path: "fixtures/ready-feature.md" })
  const second = wrapper.projectSpecContract(ready.text, { path: "fixtures/ready-feature.md" })
  const third = typed.projectSpecContract(ready.text, { path: "fixtures/ready-feature.md" })
  assert.deepEqual(first, second)
  assert.deepEqual(third, first)
  assert.equal(JSON.stringify(typed.projectSpecContract(ready.text, { path: "fixtures/ready-feature.md" })), JSON.stringify(first))
  assert.equal(ready.text, snapshot)
  const readiness = wrapper.evaluateSpecReadiness(first)
  assert.deepEqual(typed.evaluateSpecReadiness(third), readiness)
  assert.equal(wrapper.renderSpecContract(first), typed.renderSpecContract(third))
  assert.equal(wrapper.renderSpecReadiness(readiness), typed.renderSpecReadiness(readiness))
  assert.equal(typeof readiness.contract_digest, "string")
  assert.match(readiness.contract_digest, /^sha256:[a-f0-9]{64}$/)
})

test("deliberate drift negative control fails when any output or digest changes", () => {
  const expected = ORACLE.fixture_oracles.find((item) => item.name === "ready-feature")
  const readyText = fixture().cases.find((item) => item.name === "ready-feature").text
  const actual = observe(readyText, expected.path)
  assertOracleMatches(expected, actual)

  const mutations = {
    contract_json: (copy) => { copy.contract_json = copy.contract_json.replace('"profile":{"name":"feature"', '"profile":{"name":"bug"') },
    readiness_json: (copy) => { copy.readiness_json = copy.readiness_json.replace('"status":"ready"', '"status":"blocked"') },
    render_contract: (copy) => { copy.render_contract = `${copy.render_contract}x` },
    render_readiness: (copy) => { copy.render_readiness = `${copy.render_readiness}x` },
    contract_digest: (copy) => { copy.digests.contract_canonical = `sha256:${"0".repeat(64)}` },
    readiness_digest: (copy) => { copy.digests.readiness_canonical = `sha256:${"0".repeat(64)}` },
    render_contract_digest: (copy) => { copy.digests.render_contract = `sha256:${"0".repeat(64)}` },
    render_readiness_digest: (copy) => { copy.digests.render_readiness = `sha256:${"0".repeat(64)}` },
  }
  for (const [label, mutate] of Object.entries(mutations)) {
    const driftedExpected = structuredClone(expected)
    mutate(driftedExpected)
    assert.throws(
      () => assertOracleMatches(driftedExpected, actual),
      (error) => error instanceof Error && /^oracle drift for ready-feature: /.test(error.message),
      `expected oracle drift when ${label} changes`,
    )
  }
  const driftedActual = structuredClone(actual)
  driftedActual.render_readiness = `${driftedActual.render_readiness}drift`
  assert.throws(() => assertOracleMatches(expected, driftedActual), /oracle drift for ready-feature: render_readiness/)
})

test("typed source is pure: deterministic imports only, no cycles, no effects, and no escape hatches", () => {
  const typedPath = join(repo, "src/capabilities/spec/contract.ts")
  const source = readFileSync(typedPath, "utf8")
  const code = stripComments(source)

  const specifiers = [...code.matchAll(/import\s+[^;]*?from\s+"([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(
    specifiers.slice().sort(),
    ["../../kernel/contracts/markdown.ts", "../evidence/contract.ts", "node:crypto"].sort(),
  )
  assert.doesNotMatch(code, /\bimport\s*\(/)
  assert.doesNotMatch(code, /\brequire\s*\(/)

  const allowedForbidden = [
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
  for (const pattern of allowedForbidden) {
    assert.doesNotMatch(code, pattern, `forbidden purity pattern ${pattern}`)
  }

  const escapePatterns = [
    /\bany\b/,
    /\bas\s+(?:any|unknown|const|[A-Za-z_][A-Za-z0-9_]*\b)/,
    /[A-Za-z0-9_\)\]]!(?!=)/,
    /@ts-ignore/,
    /@ts-expect-error/,
    /@ts-nocheck/,
  ]
  for (const pattern of escapePatterns) {
    assert.doesNotMatch(code, pattern, `forbidden escape pattern ${pattern}`)
  }

  const resolveLocal = (fromFile, specifier) => resolve(dirname(fromFile), specifier)
  const localImports = (file) => {
    const fileCode = stripComments(readFileSync(file, "utf8"))
    return [...fileCode.matchAll(/from\s+"([^"]+)"/g)]
      .map((match) => match[1])
      .filter((specifier) => specifier.startsWith("."))
      .map((specifier) => resolveLocal(file, specifier))
  }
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
  visit(typedPath, [])
  assert.deepEqual(
    [...visited].sort(),
    [
      join(repo, "src/capabilities/evidence/contract.ts"),
      join(repo, "src/capabilities/spec/contract.ts"),
      join(repo, "src/kernel/contracts/markdown.ts"),
    ].sort(),
  )
})

test("CLI JSON and text output match the captured oracle and the wrapper without writes", () => {
  const data = fixture()
  const item = data.cases.find((entry) => entry.name === "blocking-question-ready-claim")
  const expected = ORACLE.fixture_oracles.find((entry) => entry.name === item.name)
  const dir = mkdtempSync(join(tmpdir(), "spec-contract-typed-"))
  try {
    mkdirSync(join(dir, "fixtures"), { recursive: true })
    const specPath = join(dir, "fixtures", `${item.name}.md`)
    writeFileSync(specPath, item.text)
    const before = readFileSync(specPath, "utf8")
    const entriesBefore = readdirSync(dir).sort()
    const env = { ...process.env, LC_ALL: "C", TZ: "UTC" }
    const jsonRun = spawnSync(
      process.execPath,
      [cli, "--spec", `fixtures/${item.name}.md`, "--json"],
      { cwd: dir, encoding: "utf8", env },
    )
    assert.equal(jsonRun.status, 0, jsonRun.stderr)
    const parsed = JSON.parse(jsonRun.stdout)
    assert.deepEqual(parsed.contract, JSON.parse(expected.contract_json))
    assert.deepEqual(parsed.readiness, JSON.parse(expected.readiness_json))
    assert.equal(JSON.stringify(parsed.contract), expected.contract_json)
    assert.equal(JSON.stringify(parsed.readiness), expected.readiness_json)
    const textRun = spawnSync(
      process.execPath,
      [cli, "--spec", `fixtures/${item.name}.md`],
      { cwd: dir, encoding: "utf8", env },
    )
    assert.equal(textRun.status, 0, textRun.stderr)
    assert.equal(textRun.stdout, expected.render_contract + expected.render_readiness)
    assert.equal(readFileSync(specPath, "utf8"), before)
    assert.deepEqual(readdirSync(dir).sort(), entriesBefore)
    assert.deepEqual(readdirSync(join(dir, "fixtures")).sort(), [`${item.name}.md`])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("implementation-contract and decision-frontier consumers stay compatible through the wrapper", () => {
  const implementationFixture = JSON.parse(
    readFileSync(join(repo, "scripts/lib/fixtures/implementation-contracts.json"), "utf8"),
  )
  const valid = implementationFixture.cases.find((item) => item.name === "valid")
  const implementation = projectImplementationContract({
    specText: valid.specText,
    specPath: "docs/specs/SPEC-9100-demo.md",
    promptText: valid.promptText,
    promptPath: "docs/prompts/SPEC-9100-demo.prompt.md",
    snapshot: valid.snapshot,
    exceptions: valid.exceptions,
  })
  assert.equal(implementation.ok, true)
  const projected = wrapper.projectSpecContract(valid.specText, { path: "docs/specs/SPEC-9100-demo.md" })
  assert.equal(implementation.contract.spec.digest, projected.spec.digest)
  assert.match(implementation.contract.contract_sha, /^[a-f0-9]{64}$/)

  const frontierFixture = JSON.parse(
    readFileSync(join(repo, "scripts/lib/fixtures/decision-frontiers.json"), "utf8"),
  )
  const validFrontier = frontierFixture.validation_cases.find((item) => item.name === "valid-open")
  const ready = fixture().cases.find((item) => item.name === "ready-feature")
  const readiness = wrapper.evaluateSpecReadiness(
    wrapper.projectSpecContract(ready.text, { path: "fixtures/ready-feature.md" }),
  )
  const readinessBefore = structuredClone(readiness)
  const frontierBefore = structuredClone(validFrontier.frontier)
  const applied = applyFrontierToReadiness(readiness, validFrontier.frontier, { specId: null })
  assert.equal(applied.authorization, false)
  assert.match(applied.frontier.digest, /^sha256:[a-f0-9]{64}$/)
  assert.equal(applied.frontier.id, validFrontier.frontier.id)
  assert.deepEqual(readiness, readinessBefore)
  assert.deepEqual(validFrontier.frontier, frontierBefore)
})
