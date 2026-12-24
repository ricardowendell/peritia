// domain-projection-typed.test.mjs — model-free differential, parity, purity
// and drift evidence for the SPEC-0235 strict TypeScript DomainProjection and
// glossary extraction.
//
// Every validation, parse, projection, renderer, glossary and throw oracle
// below was captured from the pre-extraction scripts/lib/domain-projection.mjs
// and scripts/lib/decision-integrity.mjs at base commit
// a861e84e5a306e20145ce708741d874dfbb77619 (domain-projection.mjs SHA-256
// f87df6ecf6658eb3aabd31ee4034f92e3b08dd9e8ed50c93cab9fb6513ca2eda) before the
// typed owners existed. The embedded oracle is compared against both the
// unchanged compatibility paths and the strict TypeScript owners over all 11
// item, 17 domain and 5 glossary frozen cases, 7 glossary document fixture
// cases and 131 edge, malformed, throw and renderer cases. Frozen fixture,
// existing test, CLI, kernel parser and accepted glossary hashes are pinned
// below. No model, network, paid draw or repository write happens.

import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const wrapper = await import("./domain-projection.mjs")
const typed = await import("../../src/capabilities/decisions/domain-projection.ts")
const legacy = await import("./decision-integrity.mjs")
const glossary = await import("../../src/capabilities/decisions/glossary.ts")

const ORACLE = {
  "captured_from": "a861e84e5a306e20145ce708741d874dfbb77619",
  "captured_from_file": "scripts/lib/domain-projection.mjs",
  "captured_from_file_sha256": "f87df6ecf6658eb3aabd31ee4034f92e3b08dd9e8ed50c93cab9fb6513ca2eda",
  "legacy_decision_integrity_sha256": "7576cca787ec6f34fd6aa51eb8905cd4081c6e645c3a366321e2232f2436d8dc",
  "constants": {
    "SCHEMA_VERSION": "1.0.0",
    "PRODUCER": {
      "name": "domain-projection",
      "version": "1.0.0"
    },
    "ITEM_TYPES": [
      "term",
      "invariant",
      "example",
      "bounded_context"
    ]
  },
  "legacy_export_names": {
    "domain-projection": [
      "ITEM_TYPES",
      "PRODUCER",
      "SCHEMA_VERSION",
      "parseDomainMarkdown",
      "projectGlossaryTerms",
      "renderDomainProjection",
      "validateDomainItem",
      "validateDomainMarkdown"
    ],
    "decision-integrity": [
      "ACCEPTED_STATUS",
      "CANDIDATE_STATUSES",
      "GLOSSARY_STATUSES",
      "HYPOTHESIS_STATUSES",
      "PRODUCER",
      "SCHEMA_VERSION",
      "nextAdrNumber",
      "parseAdrStatus",
      "parseGlossary",
      "planAdrRecording",
      "renderAdr",
      "renderIndexRow",
      "setAdrStatus",
      "validateDecisionRecord",
      "validateGlossaryDocument",
      "validateGlossaryTerm"
    ]
  },
  "legacy_function_lengths": {
    "domain-projection": {
      "parseDomainMarkdown": 1,
      "projectGlossaryTerms": 1,
      "renderDomainProjection": 1,
      "validateDomainItem": 1,
      "validateDomainMarkdown": 1
    },
    "decision-integrity": {
      "nextAdrNumber": 1,
      "parseAdrStatus": 1,
      "parseGlossary": 1,
      "planAdrRecording": 0,
      "renderAdr": 1,
      "renderIndexRow": 1,
      "setAdrStatus": 2,
      "validateDecisionRecord": 1,
      "validateGlossaryDocument": 1,
      "validateGlossaryTerm": 1
    }
  },
  "item_oracles": [
    {
      "name": "valid-term",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "valid-bounded-context",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"item\":{\"type\":\"bounded_context\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "candidate-item",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-confirmed\",\"path\":\"status\",\"message\":\"a candidate domain item never projects\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "hypothesis-item",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"hypothesis-not-confirmed\",\"path\":\"status\",\"message\":\"a hypothesis domain item never projects\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "unconfirmed-item",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain item status must be explicitly confirmed\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "missing-authority",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"confirmed domain item needs human authority\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "missing-provenance",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"confirmed domain item needs confirmed_by and source provenance\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"\",\"source\":\"\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "missing-consumer",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"domain item needs a named consumer benefit\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"\"}}"
      }
    },
    {
      "name": "missing-name",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-name\",\"path\":\"name\",\"message\":\"domain item needs a name\"}],\"item\":{\"type\":\"term\",\"name\":\"\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "missing-statement",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-meaning\",\"path\":\"statement\",\"message\":\"domain item needs a confirmed statement/meaning\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "invalid-type",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-domain-type\",\"path\":\"type\",\"message\":\"type must be one of term, invariant, example, bounded_context\"}],\"item\":{\"type\":\"rumor\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept before automatic deletion.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    }
  ],
  "domain_oracles": [
    {
      "name": "valid-full",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04\",\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source_document\":\"session turn 2\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\"}],\"invariants\":[{\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\"}],\"examples\":[{\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\"}],\"bounded_contexts\":[{\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\"}],\"semantic_equivalence\":\"unknown\"}}"
      },
      "render": {
        "json": "\"DomainProjection retention (groom-backlog) — OK\\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 1 | invariants: 1 | examples: 1 | bounded_contexts: 1 | semantic_equivalence: unknown\\nno findings\\n\"",
        "text": "DomainProjection retention (groom-backlog) — OK\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 1 | invariants: 1 | examples: 1 | bounded_contexts: 1 | semantic_equivalence: unknown\nno findings\n"
      }
    },
    {
      "name": "valid-consumer-match",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04\",\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source_document\":\"session turn 2\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\"}],\"invariants\":[{\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\"}],\"examples\":[{\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\"}],\"bounded_contexts\":[{\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\"}],\"semantic_equivalence\":\"unknown\"}}"
      },
      "render": {
        "json": "\"DomainProjection retention (groom-backlog) — OK\\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 1 | invariants: 1 | examples: 1 | bounded_contexts: 1 | semantic_equivalence: unknown\\nno findings\\n\"",
        "text": "DomainProjection retention (groom-backlog) — OK\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 1 | invariants: 1 | examples: 1 | bounded_contexts: 1 | semantic_equivalence: unknown\nno findings\n"
      }
    },
    {
      "name": "consumer-mismatch",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"consumer-mismatch\",\"path\":\"consumer\",\"message\":\"domain document is for consumer groom-backlog, not record-decision\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] consumer-mismatch consumer — domain document is for consumer groom-backlog, not record-decision\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] consumer-mismatch consumer — domain document is for consumer groom-backlog, not record-decision\n"
      }
    },
    {
      "name": "candidate-document",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"candidate\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-confirmed\",\"path\":\"status\",\"message\":\"a candidate domain document never projects\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] candidate-not-confirmed status — a candidate domain document never projects\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] candidate-not-confirmed status — a candidate domain document never projects\n"
      }
    },
    {
      "name": "hypothesis-document",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"hypothesis\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"hypothesis-not-confirmed\",\"path\":\"status\",\"message\":\"a hypothesis domain document never projects\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] hypothesis-not-confirmed status — a hypothesis domain document never projects\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] hypothesis-not-confirmed status — a hypothesis domain document never projects\n"
      }
    },
    {
      "name": "unconfirmed-document",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":11},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":14},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":17},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":20}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain document status must be explicitly confirmed\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] unconfirmed-domain-item status — domain document status must be explicitly confirmed\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] unconfirmed-domain-item status — domain document status must be explicitly confirmed\n"
      }
    },
    {
      "name": "missing-authority",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":11},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":14},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":17},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":20}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"domain document needs human authority\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] missing-human-authority authority — domain document needs human authority\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] missing-human-authority authority — domain document needs human authority\n"
      }
    },
    {
      "name": "missing-provenance",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":11},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":14},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":17},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":20}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"domain document needs confirmed_by and source\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] missing-domain-provenance provenance — domain document needs confirmed_by and source\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] missing-domain-provenance provenance — domain document needs confirmed_by and source\n"
      }
    },
    {
      "name": "missing-domain",
      "parse": {
        "json": "{\"data\":{\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":11},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":14},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":17},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":20}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain\",\"path\":\"domain\",\"message\":\"domain document needs a domain name\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] missing-domain domain — domain document needs a domain name\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] missing-domain domain — domain document needs a domain name\n"
      }
    },
    {
      "name": "missing-consumer",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":11},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":14},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":17},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":20}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"domain document needs a named consumer benefit\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] missing-consumer-benefit consumer — domain document needs a named consumer benefit\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] missing-consumer-benefit consumer — domain document needs a named consumer benefit\n"
      }
    },
    {
      "name": "no-items",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-items\",\"path\":\"items\",\"message\":\"domain document has no confirmed items\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] missing-domain-items items — domain document has no confirmed items\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] missing-domain-items items — domain document has no confirmed items\n"
      }
    },
    {
      "name": "candidate-item",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"candidate\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-confirmed\",\"path\":\"term.Retention period\",\"message\":\"Retention period is marked candidate\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] candidate-not-confirmed term.Retention period — Retention period is marked candidate\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] candidate-not-confirmed term.Retention period — Retention period is marked candidate\n"
      }
    },
    {
      "name": "hypothesis-item",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"hypothesis\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"hypothesis-not-confirmed\",\"path\":\"term.Retention period\",\"message\":\"Retention period is marked hypothesis\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] hypothesis-not-confirmed term.Retention period — Retention period is marked hypothesis\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] hypothesis-not-confirmed term.Retention period — Retention period is marked hypothesis\n"
      }
    },
    {
      "name": "unmarked-item",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":null,\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"term.Retention period\",\"message\":\"Retention period lacks an explicit [confirmed] marker\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] unconfirmed-domain-item term.Retention period — Retention period lacks an explicit [confirmed] marker\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] unconfirmed-domain-item term.Retention period — Retention period lacks an explicit [confirmed] marker\n"
      }
    },
    {
      "name": "malformed-item",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[{\"type\":\"term\",\"line\":12,\"raw\":\"- [confirmed] Retention period is a mystery\"}],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain-item\",\"path\":\"lines.12\",\"message\":\"malformed term item: - [confirmed] Retention period is a mystery\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] malformed-domain-item lines.12 — malformed term item: - [confirmed] Retention period is a mystery\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] malformed-domain-item lines.12 — malformed term item: - [confirmed] Retention period is a mystery\n"
      }
    },
    {
      "name": "missing-meaning",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-meaning\",\"path\":\"term.Retention period\",\"message\":\"Retention period has no meaning/statement\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] missing-domain-meaning term.Retention period — Retention period has no meaning/statement\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] missing-domain-meaning term.Retention period — Retention period has no meaning/statement\n"
      }
    },
    {
      "name": "duplicate-item",
      "parse": {
        "json": "{\"data\":{\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"status\":\"confirmed\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\",\"line\":12},{\"type\":\"invariant\",\"marker\":\"confirmed\",\"name\":\"Retention period\",\"statement\":\"a duplicate name.\",\"line\":15},{\"type\":\"example\",\"marker\":\"confirmed\",\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\",\"line\":18},{\"type\":\"bounded_context\",\"marker\":\"confirmed\",\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\",\"line\":21}],\"malformed\":[],\"error\":null}"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"duplicate-domain-item\",\"path\":\"invariant.Retention period\",\"message\":\"duplicate domain item Retention period\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] duplicate-domain-item invariant.Retention period — duplicate domain item Retention period\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] duplicate-domain-item invariant.Retention period — duplicate domain item Retention period\n"
      }
    }
  ],
  "glossary_oracles": [
    {
      "name": "valid-glossary",
      "project": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:15568797649cc77ed57cde09a48418097a12e71efbb78e583b07640acde95022\",\"domain\":\"glossary\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"project glossary\",\"source_document\":\"docs/glossary.md\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"avoids\":\"storage age\"},{\"name\":\"DecisionFrontier\",\"statement\":\"The fuller decision graph persisted only when needed.\",\"avoids\":\"open questions file\"}],\"invariants\":[],\"examples\":[],\"bounded_contexts\":[],\"semantic_equivalence\":\"unknown\"}}"
      },
      "render": {
        "json": "\"DomainProjection glossary (groom-backlog) — OK\\nsource: markdown sha256:15568797649cc77ed57cde09a48418097a12e71efbb78e583b07640acde95022 | terms: 2 | invariants: 0 | examples: 0 | bounded_contexts: 0 | semantic_equivalence: unknown\\nno findings\\n\"",
        "text": "DomainProjection glossary (groom-backlog) — OK\nsource: markdown sha256:15568797649cc77ed57cde09a48418097a12e71efbb78e583b07640acde95022 | terms: 2 | invariants: 0 | examples: 0 | bounded_contexts: 0 | semantic_equivalence: unknown\nno findings\n"
      },
      "parse": {
        "json": "[{\"term\":\"Retention period\",\"meaning\":\"How long exported reports are kept.\",\"avoids\":\"storage age\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3},{\"term\":\"DecisionFrontier\",\"meaning\":\"The fuller decision graph persisted only when needed.\",\"avoids\":\"open questions file\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":7}]"
      },
      "validate": {
        "json": "{\"ok\":true,\"findings\":[],\"terms\":[{\"term\":\"Retention period\",\"status\":\"accepted\",\"line\":3},{\"term\":\"DecisionFrontier\",\"status\":\"accepted\",\"line\":7}]}"
      }
    },
    {
      "name": "missing-consumer",
      "project": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"glossary projection needs a named consumer benefit\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] missing-consumer-benefit consumer — glossary projection needs a named consumer benefit\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] missing-consumer-benefit consumer — glossary projection needs a named consumer benefit\n"
      },
      "parse": {
        "json": "[{\"term\":\"Retention period\",\"meaning\":\"How long exported reports are kept.\",\"avoids\":\"storage age\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3},{\"term\":\"DecisionFrontier\",\"meaning\":\"The fuller decision graph persisted only when needed.\",\"avoids\":\"open questions file\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":7}]"
      },
      "validate": {
        "json": "{\"ok\":true,\"findings\":[],\"terms\":[{\"term\":\"Retention period\",\"status\":\"accepted\",\"line\":3},{\"term\":\"DecisionFrontier\",\"status\":\"accepted\",\"line\":7}]}"
      }
    },
    {
      "name": "missing-provenance",
      "project": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"glossary projection needs confirmed_by and source\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] missing-domain-provenance provenance — glossary projection needs confirmed_by and source\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] missing-domain-provenance provenance — glossary projection needs confirmed_by and source\n"
      },
      "parse": {
        "json": "[{\"term\":\"Retention period\",\"meaning\":\"How long exported reports are kept.\",\"avoids\":\"storage age\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3},{\"term\":\"DecisionFrontier\",\"meaning\":\"The fuller decision graph persisted only when needed.\",\"avoids\":\"open questions file\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":7}]"
      },
      "validate": {
        "json": "{\"ok\":true,\"findings\":[],\"terms\":[{\"term\":\"Retention period\",\"status\":\"accepted\",\"line\":3},{\"term\":\"DecisionFrontier\",\"status\":\"accepted\",\"line\":7}]}"
      }
    },
    {
      "name": "candidate-glossary",
      "project": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-accepted\",\"path\":\"terms.Guess\",\"message\":\"Guess is a candidate term\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] candidate-not-accepted terms.Guess — Guess is a candidate term\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] candidate-not-accepted terms.Guess — Guess is a candidate term\n"
      },
      "parse": {
        "json": "[{\"term\":\"Guess\",\"meaning\":\"A guess.\",\"avoids\":\"\",\"status\":\"candidate\",\"provenance\":\"\",\"line\":3}]"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-accepted\",\"path\":\"terms.Guess\",\"message\":\"Guess is a candidate term\"}],\"terms\":[{\"term\":\"Guess\",\"status\":\"candidate\",\"line\":3}]}"
      }
    },
    {
      "name": "hypothesis-glossary",
      "project": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"hypothesis-not-accepted\",\"path\":\"terms.Maybe\",\"message\":\"Maybe is a hypothesis\"}],\"projection\":null}"
      },
      "render": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] hypothesis-not-accepted terms.Maybe — Maybe is a hypothesis\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] hypothesis-not-accepted terms.Maybe — Maybe is a hypothesis\n"
      },
      "parse": {
        "json": "[{\"term\":\"Maybe\",\"meaning\":\"Maybe.\",\"avoids\":\"\",\"status\":\"hypothesis\",\"provenance\":\"\",\"line\":3}]"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"hypothesis-not-accepted\",\"path\":\"terms.Maybe\",\"message\":\"Maybe is a hypothesis\"}],\"terms\":[{\"term\":\"Maybe\",\"status\":\"hypothesis\",\"line\":3}]}"
      }
    }
  ],
  "decision_glossary_oracles": [
    {
      "name": "valid-document",
      "parse": {
        "json": "[{\"term\":\"Evidence receipt\",\"meaning\":\"A producer record.\",\"avoids\":\"certificate\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3},{\"term\":\"Gate\",\"meaning\":\"A pure decision.\",\"avoids\":\"verdict\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":7}]"
      },
      "validate": {
        "json": "{\"ok\":true,\"findings\":[],\"terms\":[{\"term\":\"Evidence receipt\",\"status\":\"accepted\",\"line\":3},{\"term\":\"Gate\",\"status\":\"accepted\",\"line\":7}]}"
      }
    },
    {
      "name": "candidate-document",
      "parse": {
        "json": "[{\"term\":\"Candidate term\",\"meaning\":\"Still under discussion.\",\"avoids\":\"\",\"status\":\"candidate\",\"provenance\":\"\",\"line\":3}]"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-accepted\",\"path\":\"terms.Candidate term\",\"message\":\"Candidate term is a candidate term\"}],\"terms\":[{\"term\":\"Candidate term\",\"status\":\"candidate\",\"line\":3}]}"
      }
    },
    {
      "name": "hypothesis-document",
      "parse": {
        "json": "[{\"term\":\"Guess term\",\"meaning\":\"A falsifiable guess.\",\"avoids\":\"\",\"status\":\"hypothesis\",\"provenance\":\"\",\"line\":3}]"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"hypothesis-not-accepted\",\"path\":\"terms.Guess term\",\"message\":\"Guess term is a hypothesis\"}],\"terms\":[{\"term\":\"Guess term\",\"status\":\"hypothesis\",\"line\":3}]}"
      }
    },
    {
      "name": "duplicate-term",
      "parse": {
        "json": "[{\"term\":\"Gate\",\"meaning\":\"A pure decision.\",\"avoids\":\"\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3},{\"term\":\"gate\",\"meaning\":\"Another meaning.\",\"avoids\":\"\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":6}]"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"duplicate-glossary-term\",\"path\":\"terms.gate\",\"message\":\"gate appears more than once\"}],\"terms\":[{\"term\":\"Gate\",\"status\":\"accepted\",\"line\":3},{\"term\":\"gate\",\"status\":\"accepted\",\"line\":6}]}"
      }
    },
    {
      "name": "missing-meaning",
      "parse": {
        "json": "[{\"term\":\"Mystery\",\"meaning\":\"\",\"avoids\":\"guess\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3}]"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-meaning\",\"path\":\"terms.Mystery\",\"message\":\"Mystery has no meaning\"}],\"terms\":[{\"term\":\"Mystery\",\"status\":\"accepted\",\"line\":3}]}"
      }
    },
    {
      "name": "empty-document",
      "parse": {
        "json": "[]"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"}],\"terms\":[]}"
      }
    },
    {
      "name": "non-human-provenance",
      "parse": {
        "json": "[{\"term\":\"Gate\",\"meaning\":\"A pure decision.\",\"avoids\":\"\",\"status\":\"accepted\",\"provenance\":\"model guessed it\",\"line\":3}]"
      },
      "validate": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-provenance\",\"path\":\"terms.Gate\",\"message\":\"Gate provenance must name human confirmation\"}],\"terms\":[{\"term\":\"Gate\",\"status\":\"accepted\",\"line\":3}]}"
      }
    }
  ],
  "docs_glossary": {
    "parse_count": 58,
    "parse_sha256": "30d2b2660fa12d352fbba6dd95a7878a185027d1d93d4c9270e4860798621e80",
    "validate_ok": true,
    "validate_findings": 0,
    "validate_terms": 58,
    "validate_sha256": "4d8080356e5deb9d8a0c904d75f59b436a17fbc66448d0645e1a8fc58172a705"
  },
  "edge_oracles": [
    {
      "name": "item-null",
      "target": "validateDomainItem",
      "args": [
        null
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain-item\",\"path\":\"item\",\"message\":\"domain item must be an object\"}],\"item\":null}"
      }
    },
    {
      "name": "item-undefined",
      "target": "validateDomainItem",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain-item\",\"path\":\"item\",\"message\":\"domain item must be an object\"}],\"item\":null}"
      }
    },
    {
      "name": "item-array",
      "target": "validateDomainItem",
      "args": [
        []
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain-item\",\"path\":\"item\",\"message\":\"domain item must be an object\"}],\"item\":null}"
      }
    },
    {
      "name": "item-string",
      "target": "validateDomainItem",
      "args": [
        "domain"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain-item\",\"path\":\"item\",\"message\":\"domain item must be an object\"}],\"item\":null}"
      }
    },
    {
      "name": "item-number",
      "target": "validateDomainItem",
      "args": [
        5
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain-item\",\"path\":\"item\",\"message\":\"domain item must be an object\"}],\"item\":null}"
      }
    },
    {
      "name": "item-boolean",
      "target": "validateDomainItem",
      "args": [
        true
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain-item\",\"path\":\"item\",\"message\":\"domain item must be an object\"}],\"item\":null}"
      }
    },
    {
      "name": "item-empty-object",
      "target": "validateDomainItem",
      "args": [
        {}
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-domain-type\",\"path\":\"type\",\"message\":\"type must be one of term, invariant, example, bounded_context\"},{\"level\":\"error\",\"code\":\"missing-domain-name\",\"path\":\"name\",\"message\":\"domain item needs a name\"},{\"level\":\"error\",\"code\":\"missing-domain-meaning\",\"path\":\"statement\",\"message\":\"domain item needs a confirmed statement/meaning\"},{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain item status must be explicitly confirmed\"},{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"confirmed domain item needs human authority\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"confirmed domain item needs confirmed_by and source provenance\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"domain item needs a named consumer benefit\"}],\"item\":{\"type\":\"\",\"name\":\"\",\"statement\":\"\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"\",\"source\":\"\"},\"consumer\":\"\"}}"
      }
    },
    {
      "name": "item-uppercase-type",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "  TERM  ",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "authority": "human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-type-number",
      "target": "validateDomainItem",
      "args": [
        {
          "type": 7,
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "authority": "human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-domain-type\",\"path\":\"type\",\"message\":\"type must be one of term, invariant, example, bounded_context\"}],\"item\":{\"type\":\"\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-status-uppercase",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "  Confirmed  ",
          "authority": "human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-status-proposed",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "proposed",
          "authority": "human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-confirmed\",\"path\":\"status\",\"message\":\"a candidate domain item never projects\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-status-open",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "open",
          "authority": "human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-confirmed\",\"path\":\"status\",\"message\":\"a candidate domain item never projects\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-status-draft",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "draft",
          "authority": "human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain item status must be explicitly confirmed\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-status-empty",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "   ",
          "authority": "human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain item status must be explicitly confirmed\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-authority-uppercase",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "authority": "Human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"confirmed domain item needs human authority\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-authority-missing",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"confirmed domain item needs human authority\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-provenance-null",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "authority": "human",
          "provenance": null,
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"confirmed domain item needs confirmed_by and source provenance\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"\",\"source\":\"\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-provenance-array",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "authority": "human",
          "provenance": [],
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"confirmed domain item needs confirmed_by and source provenance\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"\",\"source\":\"\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-provenance-missing-source",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "authority": "human",
          "provenance": {
            "confirmed_by": "lead"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"confirmed domain item needs confirmed_by and source provenance\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"lead\",\"source\":\"\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-provenance-missing-confirmed-by",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "authority": "human",
          "provenance": {
            "source": "doc"
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"confirmed domain item needs confirmed_by and source provenance\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"\",\"source\":\"doc\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-provenance-numbers",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "authority": "human",
          "provenance": {
            "confirmed_by": 1,
            "source": 2
          },
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"confirmed domain item needs confirmed_by and source provenance\"}],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"\",\"source\":\"\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "item-whitespace-collapse",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "  Retention \n period  ",
          "statement": " a\tb  c ",
          "status": "confirmed",
          "authority": "human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "  groom  backlog "
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"a b c\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom backlog\"}}"
      }
    },
    {
      "name": "item-missing-everything",
      "target": "validateDomainItem",
      "args": [
        {
          "status": "candidate"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-domain-type\",\"path\":\"type\",\"message\":\"type must be one of term, invariant, example, bounded_context\"},{\"level\":\"error\",\"code\":\"missing-domain-name\",\"path\":\"name\",\"message\":\"domain item needs a name\"},{\"level\":\"error\",\"code\":\"missing-domain-meaning\",\"path\":\"statement\",\"message\":\"domain item needs a confirmed statement/meaning\"},{\"level\":\"error\",\"code\":\"candidate-not-confirmed\",\"path\":\"status\",\"message\":\"a candidate domain item never projects\"},{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"confirmed domain item needs human authority\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"confirmed domain item needs confirmed_by and source provenance\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"domain item needs a named consumer benefit\"}],\"item\":{\"type\":\"\",\"name\":\"\",\"statement\":\"\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"\",\"source\":\"\"},\"consumer\":\"\"}}"
      }
    },
    {
      "name": "item-extra-fields",
      "target": "validateDomainItem",
      "args": [
        {
          "type": "term",
          "name": "Retention period",
          "statement": "How long exported reports are kept.",
          "status": "confirmed",
          "authority": "human",
          "provenance": {
            "confirmed_by": "product lead",
            "source": "session turn 2"
          },
          "consumer": "groom-backlog",
          "extra": "ignored",
          "recommendations": [
            "x"
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"item\":{\"type\":\"term\",\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"status\":\"confirmed\",\"authority\":\"human\",\"provenance\":{\"confirmed_by\":\"product lead\",\"source\":\"session turn 2\"},\"consumer\":\"groom-backlog\"}}"
      }
    },
    {
      "name": "parse-null",
      "target": "parseDomainMarkdown",
      "args": [
        null
      ],
      "expected": {
        "json": "{\"data\":{},\"items\":[],\"malformed\":[],\"error\":\"missing YAML frontmatter\"}"
      }
    },
    {
      "name": "parse-undefined",
      "target": "parseDomainMarkdown",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "json": "{\"data\":{},\"items\":[],\"malformed\":[],\"error\":\"missing YAML frontmatter\"}"
      }
    },
    {
      "name": "parse-empty",
      "target": "parseDomainMarkdown",
      "args": [
        ""
      ],
      "expected": {
        "json": "{\"data\":{},\"items\":[],\"malformed\":[],\"error\":\"missing YAML frontmatter\"}"
      }
    },
    {
      "name": "parse-plain-text",
      "target": "parseDomainMarkdown",
      "args": [
        "no frontmatter here"
      ],
      "expected": {
        "json": "{\"data\":{},\"items\":[],\"malformed\":[],\"error\":\"missing YAML frontmatter\"}"
      }
    },
    {
      "name": "parse-plain-bullets",
      "target": "parseDomainMarkdown",
      "args": [
        "# Domain\n\n## Terms\n- [confirmed] **T** — meaning.\n"
      ],
      "expected": {
        "json": "{\"data\":{},\"items\":[],\"malformed\":[],\"error\":\"missing YAML frontmatter\"}"
      }
    },
    {
      "name": "parse-frontmatter-only",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-unclosed-frontmatter",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n## Terms\n- [confirmed] **T** — meaning.\n"
      ],
      "expected": {
        "json": "{\"data\":{},\"items\":[],\"malformed\":[],\"error\":\"missing YAML frontmatter\"}"
      }
    },
    {
      "name": "parse-crlf",
      "target": "parseDomainMarkdown",
      "args": [
        "---\r\ndomain: x\r\n---\r\n## Terms\r\n- [confirmed] **T** — meaning.\r\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"meaning.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-unrecognized-heading",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Other\n- [confirmed] **T** — meaning.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-subheading-resets",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- [confirmed] **T** — meaning.\n#### Details\n- [confirmed] **U** — other.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"meaning.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-heading-hashes",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms ##\n- [confirmed] **T** — meaning.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"meaning.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-uppercase-section",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## BOUNDED CONTEXTS\n- ***Ctx*** — context.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"bounded_context\",\"marker\":null,\"name\":\"*Ctx*\",\"statement\":\"context.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-star-bullets",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n* [Confirmed] **T** — meaning.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"meaning.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-numbered-ignored",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n1. **T** — meaning.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-no-marker",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- **T** — meaning.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":null,\"name\":\"T\",\"statement\":\"meaning.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-marker-spaces",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- [  Confirmed  ] **  T  ** —   meaning   one.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"meaning one.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-colon-separator",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- [confirmed] **T**: meaning colon.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"meaning colon.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-hyphen-separator",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- [confirmed] **T** - meaning hyphen.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"meaning hyphen.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-en-dash-separator",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- [confirmed] **T** – meaning dash.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"meaning dash.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-missing-separator",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- [confirmed] **T** meaning missing.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[],\"malformed\":[{\"type\":\"term\",\"line\":5,\"raw\":\"- [confirmed] **T** meaning missing.\"}],\"error\":null}"
      }
    },
    {
      "name": "parse-empty-name",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- [confirmed] ** ** — meaning.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"\",\"statement\":\"meaning.\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-empty-statement",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- [confirmed] **T** — .\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\".\",\"line\":5}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "parse-malformed-line",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- just text\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[],\"malformed\":[{\"type\":\"term\",\"line\":5,\"raw\":\"- just text\"}],\"error\":null}"
      }
    },
    {
      "name": "parse-multiple-malformed",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\n---\n## Terms\n- bad one\n- [confirmed] **T** — good.\n- bad two\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\"},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"good.\",\"line\":6}],\"malformed\":[{\"type\":\"term\",\"line\":5,\"raw\":\"- bad one\"},{\"type\":\"term\",\"line\":7,\"raw\":\"- bad two\"}],\"error\":null}"
      }
    },
    {
      "name": "parse-markdown-number",
      "target": "parseDomainMarkdown",
      "args": [
        5
      ],
      "expected": {
        "json": "{\"data\":{},\"items\":[],\"malformed\":[],\"error\":\"missing YAML frontmatter\"}"
      }
    },
    {
      "name": "parse-frontmatter-lists",
      "target": "parseDomainMarkdown",
      "args": [
        "---\ndomain: x\nstatus:\n  - confirmed\nfiles: []\n---\n## Terms\n- [confirmed] **T** — meaning.\n"
      ],
      "expected": {
        "json": "{\"data\":{\"domain\":\"x\",\"status\":[],\"files\":[]},\"items\":[{\"type\":\"term\",\"marker\":\"confirmed\",\"name\":\"T\",\"statement\":\"meaning.\",\"line\":8}],\"malformed\":[],\"error\":null}"
      }
    },
    {
      "name": "validate-null",
      "target": "validateDomainMarkdown",
      "args": [
        null
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain\",\"path\":\"frontmatter\",\"message\":\"missing YAML frontmatter\"},{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain document status must be explicitly confirmed\"},{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"domain document needs human authority\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"domain document needs confirmed_by and source\"},{\"level\":\"error\",\"code\":\"missing-domain\",\"path\":\"domain\",\"message\":\"domain document needs a domain name\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"domain document needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-items\",\"path\":\"items\",\"message\":\"domain document has no confirmed items\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-undefined",
      "target": "validateDomainMarkdown",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain\",\"path\":\"frontmatter\",\"message\":\"missing YAML frontmatter\"},{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain document status must be explicitly confirmed\"},{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"domain document needs human authority\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"domain document needs confirmed_by and source\"},{\"level\":\"error\",\"code\":\"missing-domain\",\"path\":\"domain\",\"message\":\"domain document needs a domain name\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"domain document needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-items\",\"path\":\"items\",\"message\":\"domain document has no confirmed items\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-empty",
      "target": "validateDomainMarkdown",
      "args": [
        ""
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain\",\"path\":\"frontmatter\",\"message\":\"missing YAML frontmatter\"},{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain document status must be explicitly confirmed\"},{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"domain document needs human authority\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"domain document needs confirmed_by and source\"},{\"level\":\"error\",\"code\":\"missing-domain\",\"path\":\"domain\",\"message\":\"domain document needs a domain name\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"domain document needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-items\",\"path\":\"items\",\"message\":\"domain document has no confirmed items\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-plain-text",
      "target": "validateDomainMarkdown",
      "args": [
        "not markdown"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain\",\"path\":\"frontmatter\",\"message\":\"missing YAML frontmatter\"},{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain document status must be explicitly confirmed\"},{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"domain document needs human authority\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"domain document needs confirmed_by and source\"},{\"level\":\"error\",\"code\":\"missing-domain\",\"path\":\"domain\",\"message\":\"domain document needs a domain name\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"domain document needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-items\",\"path\":\"items\",\"message\":\"domain document has no confirmed items\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-no-frontmatter-items",
      "target": "validateDomainMarkdown",
      "args": [
        "## Terms\n- [confirmed] **T** — meaning.\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain\",\"path\":\"frontmatter\",\"message\":\"missing YAML frontmatter\"},{\"level\":\"error\",\"code\":\"unconfirmed-domain-item\",\"path\":\"status\",\"message\":\"domain document status must be explicitly confirmed\"},{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"domain document needs human authority\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"domain document needs confirmed_by and source\"},{\"level\":\"error\",\"code\":\"missing-domain\",\"path\":\"domain\",\"message\":\"domain document needs a domain name\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"domain document needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-items\",\"path\":\"items\",\"message\":\"domain document has no confirmed items\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-valid-defaults",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n"
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04\",\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source_document\":\"session turn 2\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\"}],\"invariants\":[{\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\"}],\"examples\":[{\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\"}],\"bounded_contexts\":[{\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\"}],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "validate-valid-consumer-null",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n",
        {
          "consumer": null
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04\",\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source_document\":\"session turn 2\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\"}],\"invariants\":[{\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\"}],\"examples\":[{\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\"}],\"bounded_contexts\":[{\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\"}],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "validate-valid-consumer-match",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n",
        {
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04\",\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source_document\":\"session turn 2\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\"}],\"invariants\":[{\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\"}],\"examples\":[{\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\"}],\"bounded_contexts\":[{\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\"}],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "validate-valid-consumer-mismatch",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n",
        {
          "consumer": "record-decision"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"consumer-mismatch\",\"path\":\"consumer\",\"message\":\"domain document is for consumer groom-backlog, not record-decision\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-valid-consumer-empty",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n",
        {
          "consumer": ""
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"consumer-mismatch\",\"path\":\"consumer\",\"message\":\"domain document is for consumer groom-backlog, not \"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-uppercase-status",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: Confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n"
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:8cb73fc5a704b95d653690a7c6b514c5c8b87d6ca16f73c5346049f756acda0b\",\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source_document\":\"session turn 2\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\"}],\"invariants\":[{\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\"}],\"examples\":[{\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\"}],\"bounded_contexts\":[{\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\"}],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "validate-uppercase-authority",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: Human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"authority\",\"message\":\"domain document needs human authority\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-candidate-status-spaces",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus:   Open  \nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-confirmed\",\"path\":\"status\",\"message\":\"a candidate domain document never projects\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-whitespace-fields",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain:   retention   report  \nconsumer:   groom   backlog \nstatus: confirmed\nauthority: human\nconfirmed_by:  product   lead \nsource:  session  turn 2 \n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n"
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:07202402aea276dd055fddcd6ba76b9e8ea9da5600f19a6d45baed5937e7597f\",\"domain\":\"retention report\",\"consumer\":\"groom backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source_document\":\"session turn 2\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\"}],\"invariants\":[{\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\"}],\"examples\":[{\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\"}],\"bounded_contexts\":[{\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\"}],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "validate-duplicate-case-insensitive",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n\n## Terms\n- [confirmed] **retention period** — duplicate.\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"duplicate-domain-item\",\"path\":\"term.retention period\",\"message\":\"duplicate domain item retention period\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-marker-candidate-spaces",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [  Candidate  ] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-confirmed\",\"path\":\"term.Retention period\",\"message\":\"Retention period is marked candidate\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-marker-hypothesis-capital",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [HYPOTHESIS] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"hypothesis-not-confirmed\",\"path\":\"term.Retention period\",\"message\":\"Retention period is marked hypothesis\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-marker-empty",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-domain-item\",\"path\":\"lines.12\",\"message\":\"malformed term item: - [] **Retention period** — how long exported reports are kept before automatic deletion.\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-missing-name-bullet",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n\n## Terms\n- [confirmed] ** ** — no name.\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-name\",\"path\":\"term.line-24\",\"message\":\"domain item needs a name\"}],\"projection\":null}"
      }
    },
    {
      "name": "validate-crlf-doc",
      "target": "validateDomainMarkdown",
      "args": [
        "---\r\ndomain: retention\r\nconsumer: groom-backlog\r\nstatus: confirmed\r\nauthority: human\r\nconfirmed_by: product lead\r\nsource: session turn 2\r\n---\r\n# Domain: Retention\r\n\r\n## Terms\r\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\r\n\r\n## Invariants\r\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\r\n\r\n## Examples\r\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\r\n\r\n## Bounded contexts\r\n- [confirmed] **Retention** — report lifecycle inside the local store.\r\n"
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:f8f0ebdbd050be619845257085f73ef7fee9fb690ec43e1cc42b73b80a29775d\",\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source_document\":\"session turn 2\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\"}],\"invariants\":[{\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\"}],\"examples\":[{\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\"}],\"bounded_contexts\":[{\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\"}],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "validate-extra-sections",
      "target": "validateDomainMarkdown",
      "args": [
        "---\ndomain: retention\nconsumer: groom-backlog\nstatus: confirmed\nauthority: human\nconfirmed_by: product lead\nsource: session turn 2\n---\n# Domain: Retention\n\n## Terms\n- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.\n\n## Invariants\n- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.\n\n## Examples\n- [confirmed] **Ex-1** — a report exported 30 days ago survives a one-year policy.\n\n## Bounded contexts\n- [confirmed] **Retention** — report lifecycle inside the local store.\n\n## Unknown\n- [confirmed] **X** — ignored.\n"
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:42437f5019cdb8db2bf886e05a6a8148f7aaf0fd799fa763f579115466f4f2d8\",\"domain\":\"retention\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"product lead\",\"source_document\":\"session turn 2\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"how long exported reports are kept before automatic deletion.\"}],\"invariants\":[{\"name\":\"Inv-1\",\"statement\":\"exported reports older than the retention period are deleted.\"}],\"examples\":[{\"name\":\"Ex-1\",\"statement\":\"a report exported 30 days ago survives a one-year policy.\"}],\"bounded_contexts\":[{\"name\":\"Retention\",\"statement\":\"report lifecycle inside the local store.\"}],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "project-null",
      "target": "projectGlossaryTerms",
      "args": [
        null
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"glossary projection needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"glossary projection needs confirmed_by and source\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-undefined",
      "target": "projectGlossaryTerms",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"glossary projection needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"glossary projection needs confirmed_by and source\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-empty",
      "target": "projectGlossaryTerms",
      "args": [
        ""
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"},{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"glossary projection needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"glossary projection needs confirmed_by and source\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-number",
      "target": "projectGlossaryTerms",
      "args": [
        12,
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-defaults",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Retention period**:\nHow long exported reports are kept.\n_Avoid_: storage age\n\n**DecisionFrontier**:\nThe fuller decision graph persisted only when needed.\n_Avoid_: open questions file\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"glossary projection needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"glossary projection needs confirmed_by and source\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-partial-options",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Retention period**:\nHow long exported reports are kept.\n_Avoid_: storage age\n\n**DecisionFrontier**:\nThe fuller decision graph persisted only when needed.\n_Avoid_: open questions file\n",
        {
          "consumer": "groom-backlog"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"glossary projection needs confirmed_by and source\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-null-options",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Retention period**:\nHow long exported reports are kept.\n_Avoid_: storage age\n\n**DecisionFrontier**:\nThe fuller decision graph persisted only when needed.\n_Avoid_: open questions file\n",
        {
          "consumer": null,
          "confirmed_by": null,
          "source": null
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-consumer-benefit\",\"path\":\"consumer\",\"message\":\"glossary projection needs a named consumer benefit\"},{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"glossary projection needs confirmed_by and source\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-whitespace-options",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Retention period**:\nHow long exported reports are kept.\n_Avoid_: storage age\n\n**DecisionFrontier**:\nThe fuller decision graph persisted only when needed.\n_Avoid_: open questions file\n",
        {
          "consumer": "  groom   backlog ",
          "confirmed_by": "  lead  ",
          "source": "  docs/glossary.md  "
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:15568797649cc77ed57cde09a48418097a12e71efbb78e583b07640acde95022\",\"domain\":\"glossary\",\"consumer\":\"groom backlog\",\"authority\":\"human\",\"confirmed_by\":\"lead\",\"source_document\":\"docs/glossary.md\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"avoids\":\"storage age\"},{\"name\":\"DecisionFrontier\",\"statement\":\"The fuller decision graph persisted only when needed.\",\"avoids\":\"open questions file\"}],\"invariants\":[],\"examples\":[],\"bounded_contexts\":[],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "project-source-number",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Retention period**:\nHow long exported reports are kept.\n_Avoid_: storage age\n\n**DecisionFrontier**:\nThe fuller decision graph persisted only when needed.\n_Avoid_: open questions file\n",
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": 5
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-domain-provenance\",\"path\":\"provenance\",\"message\":\"glossary projection needs confirmed_by and source\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-candidate-status-proposed",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Term**:\nMeaning.\n_Status_: proposed\n",
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-accepted\",\"path\":\"terms.Term\",\"message\":\"Term is a candidate term\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-candidate-status-unconfirmed",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Term**:\nMeaning.\n_Status_: unconfirmed\n",
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-accepted\",\"path\":\"terms.Term\",\"message\":\"Term is a candidate term\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-unknown-status",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Term**:\nMeaning.\n_Status_: draft\n",
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unaccepted-glossary-term\",\"path\":\"terms.Term\",\"message\":\"Term has status draft\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-duplicate-terms",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Gate**:\nA.\n\n**gate**:\nB.\n",
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"duplicate-glossary-term\",\"path\":\"terms.gate\",\"message\":\"gate appears more than once\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-missing-meaning",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Mystery**:\n_Avoid_: guess\n",
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-meaning\",\"path\":\"terms.Mystery\",\"message\":\"Mystery has no meaning\"}],\"projection\":null}"
      }
    },
    {
      "name": "project-provenance-line",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**Gate**:\nA.\n_Provenance_: human reviewer\n",
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:a3cca3ace4ca8c89395e7a0fbd05fc594bd5f1140a0ac7ce44c91294397c6a4e\",\"domain\":\"glossary\",\"consumer\":\"c\",\"authority\":\"human\",\"confirmed_by\":\"p\",\"source_document\":\"s\",\"terms\":[{\"name\":\"Gate\",\"statement\":\"A.\"}],\"invariants\":[],\"examples\":[],\"bounded_contexts\":[],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "project-heading-flush",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\n**One**:\nFirst.\n## Next\n**Two**:\nSecond.\n",
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:f0fa383d9b68d0549ec71be5743a86a5cc38f37e99ad5c39a7fc4aab98e567e5\",\"domain\":\"glossary\",\"consumer\":\"c\",\"authority\":\"human\",\"confirmed_by\":\"p\",\"source_document\":\"s\",\"terms\":[{\"name\":\"One\",\"statement\":\"First.\"},{\"name\":\"Two\",\"statement\":\"Second.\"}],\"invariants\":[],\"examples\":[],\"bounded_contexts\":[],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "project-crlf-glossary",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\r\n\r\n**Retention period**:\r\nHow long exported reports are kept.\r\n_Avoid_: storage age\r\n\r\n**DecisionFrontier**:\r\nThe fuller decision graph persisted only when needed.\r\n_Avoid_: open questions file\r\n",
        {
          "consumer": "groom-backlog",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"projection\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"domain-projection\",\"version\":\"1.0.0\"},\"source\":\"markdown\",\"source_digest\":\"sha256:85a7376391e037c76f58e5349bab2d85a2f900e938dd165bc7e4db85b9970100\",\"domain\":\"glossary\",\"consumer\":\"groom-backlog\",\"authority\":\"human\",\"confirmed_by\":\"p\",\"source_document\":\"s\",\"terms\":[{\"name\":\"Retention period\",\"statement\":\"How long exported reports are kept.\",\"avoids\":\"storage age\"},{\"name\":\"DecisionFrontier\",\"statement\":\"The fuller decision graph persisted only when needed.\",\"avoids\":\"open questions file\"}],\"invariants\":[],\"examples\":[],\"bounded_contexts\":[],\"semantic_equivalence\":\"unknown\"}}"
      }
    },
    {
      "name": "project-no-terms",
      "target": "projectGlossaryTerms",
      "args": [
        "# Glossary\n\nNothing here.\n",
        {
          "consumer": "c",
          "confirmed_by": "p",
          "source": "s"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"}],\"projection\":null}"
      }
    },
    {
      "name": "render-valid-domain",
      "target": "renderDomainProjection",
      "args": [
        {
          "ok": true,
          "findings": [],
          "projection": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "domain-projection",
              "version": "1.0.0"
            },
            "source": "markdown",
            "source_digest": "sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04",
            "domain": "retention",
            "consumer": "groom-backlog",
            "authority": "human",
            "confirmed_by": "product lead",
            "source_document": "session turn 2",
            "terms": [
              {
                "name": "Retention period",
                "statement": "how long exported reports are kept before automatic deletion."
              }
            ],
            "invariants": [
              {
                "name": "Inv-1",
                "statement": "exported reports older than the retention period are deleted."
              }
            ],
            "examples": [
              {
                "name": "Ex-1",
                "statement": "a report exported 30 days ago survives a one-year policy."
              }
            ],
            "bounded_contexts": [
              {
                "name": "Retention",
                "statement": "report lifecycle inside the local store."
              }
            ],
            "semantic_equivalence": "unknown"
          }
        }
      ],
      "expected": {
        "json": "\"DomainProjection retention (groom-backlog) — OK\\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 1 | invariants: 1 | examples: 1 | bounded_contexts: 1 | semantic_equivalence: unknown\\nno findings\\n\"",
        "text": "DomainProjection retention (groom-backlog) — OK\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 1 | invariants: 1 | examples: 1 | bounded_contexts: 1 | semantic_equivalence: unknown\nno findings\n"
      }
    },
    {
      "name": "render-invalid-domain",
      "target": "renderDomainProjection",
      "args": [
        {
          "ok": false,
          "findings": [
            {
              "level": "error",
              "code": "candidate-not-confirmed",
              "path": "term.Retention period",
              "message": "Retention period is marked candidate"
            }
          ],
          "projection": null
        }
      ],
      "expected": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] candidate-not-confirmed term.Retention period — Retention period is marked candidate\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] candidate-not-confirmed term.Retention period — Retention period is marked candidate\n"
      }
    },
    {
      "name": "render-valid-glossary",
      "target": "renderDomainProjection",
      "args": [
        {
          "ok": true,
          "findings": [],
          "projection": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "domain-projection",
              "version": "1.0.0"
            },
            "source": "markdown",
            "source_digest": "sha256:15568797649cc77ed57cde09a48418097a12e71efbb78e583b07640acde95022",
            "domain": "glossary",
            "consumer": "groom-backlog",
            "authority": "human",
            "confirmed_by": "p",
            "source_document": "s",
            "terms": [
              {
                "name": "Retention period",
                "statement": "How long exported reports are kept.",
                "avoids": "storage age"
              },
              {
                "name": "DecisionFrontier",
                "statement": "The fuller decision graph persisted only when needed.",
                "avoids": "open questions file"
              }
            ],
            "invariants": [],
            "examples": [],
            "bounded_contexts": [],
            "semantic_equivalence": "unknown"
          }
        }
      ],
      "expected": {
        "json": "\"DomainProjection glossary (groom-backlog) — OK\\nsource: markdown sha256:15568797649cc77ed57cde09a48418097a12e71efbb78e583b07640acde95022 | terms: 2 | invariants: 0 | examples: 0 | bounded_contexts: 0 | semantic_equivalence: unknown\\nno findings\\n\"",
        "text": "DomainProjection glossary (groom-backlog) — OK\nsource: markdown sha256:15568797649cc77ed57cde09a48418097a12e71efbb78e583b07640acde95022 | terms: 2 | invariants: 0 | examples: 0 | bounded_contexts: 0 | semantic_equivalence: unknown\nno findings\n"
      }
    },
    {
      "name": "render-empty-findings-valid",
      "target": "renderDomainProjection",
      "args": [
        {
          "ok": true,
          "findings": [],
          "projection": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "domain-projection",
              "version": "1.0.0"
            },
            "source": "markdown",
            "source_digest": "sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04",
            "domain": "retention",
            "consumer": "groom-backlog",
            "authority": "human",
            "confirmed_by": "product lead",
            "source_document": "session turn 2",
            "terms": [
              {
                "name": "Retention period",
                "statement": "how long exported reports are kept before automatic deletion."
              }
            ],
            "invariants": [
              {
                "name": "Inv-1",
                "statement": "exported reports older than the retention period are deleted."
              }
            ],
            "examples": [
              {
                "name": "Ex-1",
                "statement": "a report exported 30 days ago survives a one-year policy."
              }
            ],
            "bounded_contexts": [
              {
                "name": "Retention",
                "statement": "report lifecycle inside the local store."
              }
            ],
            "semantic_equivalence": "unknown"
          }
        }
      ],
      "expected": {
        "json": "\"DomainProjection retention (groom-backlog) — OK\\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 1 | invariants: 1 | examples: 1 | bounded_contexts: 1 | semantic_equivalence: unknown\\nno findings\\n\"",
        "text": "DomainProjection retention (groom-backlog) — OK\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 1 | invariants: 1 | examples: 1 | bounded_contexts: 1 | semantic_equivalence: unknown\nno findings\n"
      }
    },
    {
      "name": "render-projection-with-extra",
      "target": "renderDomainProjection",
      "args": [
        {
          "ok": true,
          "findings": [],
          "projection": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "domain-projection",
              "version": "1.0.0"
            },
            "source": "markdown",
            "source_digest": "sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04",
            "domain": "",
            "consumer": "",
            "authority": "human",
            "confirmed_by": "product lead",
            "source_document": "session turn 2",
            "terms": [],
            "invariants": [],
            "examples": [],
            "bounded_contexts": [],
            "semantic_equivalence": "unknown"
          }
        }
      ],
      "expected": {
        "json": "\"DomainProjection  () — OK\\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 0 | invariants: 0 | examples: 0 | bounded_contexts: 0 | semantic_equivalence: unknown\\nno findings\\n\"",
        "text": "DomainProjection  () — OK\nsource: markdown sha256:d9fa942998a13d1bd9c05b3c22a08a48f86a8c2a8f1af575ecebe92d8be6fd04 | terms: 0 | invariants: 0 | examples: 0 | bounded_contexts: 0 | semantic_equivalence: unknown\nno findings\n"
      }
    },
    {
      "name": "render-null-projection",
      "target": "renderDomainProjection",
      "args": [
        {
          "ok": false,
          "findings": [
            {
              "level": "error",
              "code": "x",
              "path": "p",
              "message": "m"
            }
          ],
          "projection": null
        }
      ],
      "expected": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[error] x p — m\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[error] x p — m\n"
      }
    },
    {
      "name": "render-two-findings",
      "target": "renderDomainProjection",
      "args": [
        {
          "ok": false,
          "findings": [
            {
              "level": "warn",
              "code": "a",
              "path": "one",
              "message": "first"
            },
            {
              "level": "error",
              "code": "b",
              "path": "two",
              "message": "second"
            }
          ],
          "projection": null
        }
      ],
      "expected": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\n[warn] a one — first\\n[error] b two — second\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\n[warn] a one — first\n[error] b two — second\n"
      }
    },
    {
      "name": "render-null-result",
      "target": "renderDomainProjection",
      "args": [
        null
      ],
      "expected": {
        "throws": "TypeError: Cannot read properties of null (reading 'projection')"
      }
    },
    {
      "name": "render-undefined-result",
      "target": "renderDomainProjection",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "throws": "TypeError: Cannot read properties of undefined (reading 'projection')"
      }
    },
    {
      "name": "render-empty-object",
      "target": "renderDomainProjection",
      "args": [
        {}
      ],
      "expected": {
        "throws": "TypeError: result.findings is not iterable"
      }
    },
    {
      "name": "render-findings-only",
      "target": "renderDomainProjection",
      "args": [
        {
          "findings": []
        }
      ],
      "expected": {
        "json": "\"DomainProjection ? (?) — FINDINGS\\nno findings\\n\"",
        "text": "DomainProjection ? (?) — FINDINGS\nno findings\n"
      }
    },
    {
      "name": "render-array-result",
      "target": "renderDomainProjection",
      "args": [
        []
      ],
      "expected": {
        "throws": "TypeError: result.findings is not iterable"
      }
    },
    {
      "name": "glossary-parse-null",
      "target": "parseGlossary",
      "args": [
        null
      ],
      "expected": {
        "json": "[]"
      }
    },
    {
      "name": "glossary-validate-null",
      "target": "validateGlossaryDocument",
      "args": [
        null
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"}],\"terms\":[]}"
      }
    },
    {
      "name": "glossary-parse-undefined",
      "target": "parseGlossary",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "json": "[]"
      }
    },
    {
      "name": "glossary-validate-undefined",
      "target": "validateGlossaryDocument",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"}],\"terms\":[]}"
      }
    },
    {
      "name": "glossary-parse-empty",
      "target": "parseGlossary",
      "args": [
        ""
      ],
      "expected": {
        "json": "[]"
      }
    },
    {
      "name": "glossary-validate-empty",
      "target": "validateGlossaryDocument",
      "args": [
        ""
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"}],\"terms\":[]}"
      }
    },
    {
      "name": "glossary-parse-headings-only",
      "target": "parseGlossary",
      "args": [
        "# Glossary\n## Terms\n"
      ],
      "expected": {
        "json": "[]"
      }
    },
    {
      "name": "glossary-validate-headings-only",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\n## Terms\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"}],\"terms\":[]}"
      }
    },
    {
      "name": "glossary-parse-plain-lines",
      "target": "parseGlossary",
      "args": [
        "just text\nmore text\n"
      ],
      "expected": {
        "json": "[]"
      }
    },
    {
      "name": "glossary-validate-plain-lines",
      "target": "validateGlossaryDocument",
      "args": [
        "just text\nmore text\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"}],\"terms\":[]}"
      }
    },
    {
      "name": "glossary-parse-no-meaning",
      "target": "parseGlossary",
      "args": [
        "# Glossary\n\n**Term**:\n"
      ],
      "expected": {
        "json": "[{\"term\":\"Term\",\"meaning\":\"\",\"avoids\":\"\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3}]"
      }
    },
    {
      "name": "glossary-validate-no-meaning",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\n\n**Term**:\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-meaning\",\"path\":\"terms.Term\",\"message\":\"Term has no meaning\"}],\"terms\":[{\"term\":\"Term\",\"status\":\"accepted\",\"line\":3}]}"
      }
    },
    {
      "name": "glossary-parse-multiline-meaning",
      "target": "parseGlossary",
      "args": [
        "# Glossary\n\n**Term**:\nFirst line\nsecond line\n_Avoid_: old\n_Status_: accepted\n_Provenance_: human lead\n"
      ],
      "expected": {
        "json": "[{\"term\":\"Term\",\"meaning\":\"First line second line\",\"avoids\":\"old\",\"status\":\"accepted\",\"provenance\":\"human lead\",\"line\":3}]"
      }
    },
    {
      "name": "glossary-validate-multiline-meaning",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\n\n**Term**:\nFirst line\nsecond line\n_Avoid_: old\n_Status_: accepted\n_Provenance_: human lead\n"
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"terms\":[{\"term\":\"Term\",\"status\":\"accepted\",\"line\":3}]}"
      }
    },
    {
      "name": "glossary-parse-blank-flushes",
      "target": "parseGlossary",
      "args": [
        "# Glossary\n\n**One**:\nFirst.\n\nsecond block not a term\n\n**Two**:\nSecond.\n"
      ],
      "expected": {
        "json": "[{\"term\":\"One\",\"meaning\":\"First.\",\"avoids\":\"\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3},{\"term\":\"Two\",\"meaning\":\"Second.\",\"avoids\":\"\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":8}]"
      }
    },
    {
      "name": "glossary-validate-blank-flushes",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\n\n**One**:\nFirst.\n\nsecond block not a term\n\n**Two**:\nSecond.\n"
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"terms\":[{\"term\":\"One\",\"status\":\"accepted\",\"line\":3},{\"term\":\"Two\",\"status\":\"accepted\",\"line\":8}]}"
      }
    },
    {
      "name": "glossary-parse-lowercase-directives",
      "target": "parseGlossary",
      "args": [
        "# Glossary\n\n**Term**:\nMeaning.\n_avoid_: old\n_status_: proposed\n_provenance_: human lead\n"
      ],
      "expected": {
        "json": "[{\"term\":\"Term\",\"meaning\":\"Meaning.\",\"avoids\":\"old\",\"status\":\"candidate\",\"provenance\":\"human lead\",\"line\":3}]"
      }
    },
    {
      "name": "glossary-validate-lowercase-directives",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\n\n**Term**:\nMeaning.\n_avoid_: old\n_status_: proposed\n_provenance_: human lead\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-accepted\",\"path\":\"terms.Term\",\"message\":\"Term is a candidate term\"}],\"terms\":[{\"term\":\"Term\",\"status\":\"candidate\",\"line\":3}]}"
      }
    },
    {
      "name": "glossary-parse-status-unconfirmed",
      "target": "parseGlossary",
      "args": [
        "# Glossary\n\n**Term**:\nMeaning.\n_Status_: Unconfirmed\n"
      ],
      "expected": {
        "json": "[{\"term\":\"Term\",\"meaning\":\"Meaning.\",\"avoids\":\"\",\"status\":\"candidate\",\"provenance\":\"\",\"line\":3}]"
      }
    },
    {
      "name": "glossary-validate-status-unconfirmed",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\n\n**Term**:\nMeaning.\n_Status_: Unconfirmed\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"candidate-not-accepted\",\"path\":\"terms.Term\",\"message\":\"Term is a candidate term\"}],\"terms\":[{\"term\":\"Term\",\"status\":\"candidate\",\"line\":3}]}"
      }
    },
    {
      "name": "glossary-parse-status-weird",
      "target": "parseGlossary",
      "args": [
        "# Glossary\n\n**Term**:\nMeaning.\n_Status_:   Draft  \n"
      ],
      "expected": {
        "json": "[{\"term\":\"Term\",\"meaning\":\"Meaning.\",\"avoids\":\"\",\"status\":\"draft\",\"provenance\":\"\",\"line\":3}]"
      }
    },
    {
      "name": "glossary-validate-status-weird",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\n\n**Term**:\nMeaning.\n_Status_:   Draft  \n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unaccepted-glossary-term\",\"path\":\"terms.Term\",\"message\":\"Term has status draft\"}],\"terms\":[{\"term\":\"Term\",\"status\":\"draft\",\"line\":3}]}"
      }
    },
    {
      "name": "glossary-parse-whitespace-term",
      "target": "parseGlossary",
      "args": [
        "# Glossary\n\n**  Term   Name  **:\n  Meaning   here  .\n"
      ],
      "expected": {
        "json": "[{\"term\":\"Term Name\",\"meaning\":\"Meaning here .\",\"avoids\":\"\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3}]"
      }
    },
    {
      "name": "glossary-validate-whitespace-term",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\n\n**  Term   Name  **:\n  Meaning   here  .\n"
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"terms\":[{\"term\":\"Term Name\",\"status\":\"accepted\",\"line\":3}]}"
      }
    },
    {
      "name": "glossary-parse-duplicate-case",
      "target": "parseGlossary",
      "args": [
        "# Glossary\n\n**Gate**:\nA.\n\n**gate**:\nB.\n"
      ],
      "expected": {
        "json": "[{\"term\":\"Gate\",\"meaning\":\"A.\",\"avoids\":\"\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3},{\"term\":\"gate\",\"meaning\":\"B.\",\"avoids\":\"\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":6}]"
      }
    },
    {
      "name": "glossary-validate-duplicate-case",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\n\n**Gate**:\nA.\n\n**gate**:\nB.\n"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"duplicate-glossary-term\",\"path\":\"terms.gate\",\"message\":\"gate appears more than once\"}],\"terms\":[{\"term\":\"Gate\",\"status\":\"accepted\",\"line\":3},{\"term\":\"gate\",\"status\":\"accepted\",\"line\":6}]}"
      }
    },
    {
      "name": "glossary-parse-crlf",
      "target": "parseGlossary",
      "args": [
        "# Glossary\r\n\r\n**Term**:\r\nMeaning.\r\n_Avoid_: old\r\n"
      ],
      "expected": {
        "json": "[{\"term\":\"Term\",\"meaning\":\"Meaning.\",\"avoids\":\"old\",\"status\":\"accepted\",\"provenance\":\"\",\"line\":3}]"
      }
    },
    {
      "name": "glossary-validate-crlf",
      "target": "validateGlossaryDocument",
      "args": [
        "# Glossary\r\n\r\n**Term**:\r\nMeaning.\r\n_Avoid_: old\r\n"
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"terms\":[{\"term\":\"Term\",\"status\":\"accepted\",\"line\":3}]}"
      }
    },
    {
      "name": "glossary-parse-number",
      "target": "parseGlossary",
      "args": [
        12
      ],
      "expected": {
        "json": "[]"
      }
    },
    {
      "name": "glossary-validate-number",
      "target": "validateGlossaryDocument",
      "args": [
        12
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-glossary-terms\",\"path\":\"glossary\",\"message\":\"glossary has no accepted terms\"}],\"terms\":[]}"
      }
    }
  ]
}

const EXPORT_NAMES = [
  "SCHEMA_VERSION",
  "PRODUCER",
  "ITEM_TYPES",
  "validateDomainItem",
  "parseDomainMarkdown",
  "validateDomainMarkdown",
  "projectGlossaryTerms",
  "renderDomainProjection",
]

const DOMAIN_TARGETS = new Set([
  "validateDomainItem",
  "parseDomainMarkdown",
  "validateDomainMarkdown",
  "projectGlossaryTerms",
  "renderDomainProjection",
])

const GLOSSARY_TARGETS = new Set(["parseGlossary", "validateGlossaryDocument"])

const FROZEN_HASHES = {
  "scripts/lib/fixtures/domain-projections.json":
    "969cb0c1565dd18abeecb5313816d10e0eeb819ccbb182e03e02f2c08486722d",
  "scripts/lib/domain-projection.test.mjs":
    "e090eb683067140c6fc6c18d889eed68286d860a053984a2985f6a21dd8703fe",
  "scripts/domain-projection.mjs":
    "38bdc596eed3577f836d0ee686a7b45e65472d49a0010f87f459e756c02d31c3",
  "scripts/lib/fixtures/decision-integrity.json":
    "60f8f5a4effcb291c176da74ea706b3651e5161edfcbbc242c43284056ab3be8",
  "scripts/lib/decision-integrity.test.mjs":
    "ab8779faf659122121d526034509737ce7387fb5aa8e15ac9e9257a9389c32ea",
  "src/kernel/contracts/markdown.ts":
    "517e46d1413ed1c976a11e6d6993933085569438c8e6be0e30c4438b88eb22e1",
  "docs/glossary.md": "2105f8955ee7e1ca849aef57f2fb893b461e466a232bbd855c850897e8d765fe",
}

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const DOMAIN_TYPED_PATH = join(REPO, "src/capabilities/decisions/domain-projection.ts")
const GLOSSARY_TYPED_PATH = join(REPO, "src/capabilities/decisions/glossary.ts")
const WRAPPER_PATH = join(HERE, "domain-projection.mjs")
const DECISION_INTEGRITY_PATH = join(HERE, "decision-integrity.mjs")
const CLI_PATH = join(REPO, "scripts/domain-projection.mjs")

const clone = (value) => JSON.parse(JSON.stringify(value))
const sha256File = (path) => createHash("sha256").update(readFileSync(path)).digest("hex")
const sha256Text = (text) => createHash("sha256").update(String(text), "utf8").digest("hex")
const domainFixture = () =>
  JSON.parse(readFileSync(join(HERE, "fixtures/domain-projections.json"), "utf8"))
const decisionFixture = () =>
  JSON.parse(readFileSync(join(HERE, "fixtures/decision-integrity.json"), "utf8"))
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
    return {
      value,
      json: JSON.stringify(value),
      text: typeof value === "string" ? value : undefined,
    }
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
    if (actual !== expected.throws) {
      throw new Error(`oracle drift for ${label}: ${actual}`)
    }
    return
  }
  if (observed.error) {
    throw new Error(`oracle drift for ${label}: unexpected throw ${observed.error.message}`)
  }
  if (observed.json !== expected.json) throw new Error(`oracle drift for ${label}: json`)
  if (expected.text !== undefined && observed.value !== expected.text) {
    throw new Error(`oracle drift for ${label}: text`)
  }
}

function invoke(target, entry, args) {
  const fn = target[entry.target]
  if (typeof fn !== "function") throw new Error(`unknown target ${entry.target}`)
  return fn(...args)
}

test("compatibility paths re-export the strict TypeScript owners with identical exports and identities", () => {
  assert.deepEqual(Object.keys(wrapper).sort(), [...EXPORT_NAMES].sort())
  assert.deepEqual(Object.keys(typed).sort(), [...EXPORT_NAMES].sort())
  assert.deepEqual(Object.keys(wrapper).sort(), ORACLE.legacy_export_names["domain-projection"])
  assert.deepEqual(Object.keys(typed).sort(), [...EXPORT_NAMES].sort())
  for (const name of EXPORT_NAMES) {
    assert.equal(wrapper[name], typed[name], `${name} identity`)
  }
  assert.deepEqual(
    {
      SCHEMA_VERSION: wrapper.SCHEMA_VERSION,
      PRODUCER: { ...wrapper.PRODUCER },
      ITEM_TYPES: [...wrapper.ITEM_TYPES],
    },
    ORACLE.constants,
  )
  assert.deepEqual(
    {
      SCHEMA_VERSION: typed.SCHEMA_VERSION,
      PRODUCER: { ...typed.PRODUCER },
      ITEM_TYPES: [...typed.ITEM_TYPES],
    },
    ORACLE.constants,
  )
  for (const value of [wrapper.PRODUCER, wrapper.ITEM_TYPES, typed.PRODUCER, typed.ITEM_TYPES]) {
    assert.equal(Object.isFrozen(value), true)
  }
  const lengths = Object.fromEntries(
    Object.entries(typed)
      .filter(([, value]) => typeof value === "function")
      .map(([key, value]) => [key, value.length]),
  )
  assert.deepEqual(lengths, ORACLE.legacy_function_lengths["domain-projection"])

  assert.deepEqual(Object.keys(legacy).sort(), ORACLE.legacy_export_names["decision-integrity"])
  assert.deepEqual(Object.keys(glossary).sort(), [...GLOSSARY_TARGETS].sort())
  assert.equal(legacy.parseGlossary, glossary.parseGlossary)
  assert.equal(legacy.validateGlossaryDocument, glossary.validateGlossaryDocument)
  const legacyLengths = Object.fromEntries(
    Object.entries(legacy)
      .filter(([, value]) => typeof value === "function")
      .map(([key, value]) => [key, value.length]),
  )
  assert.deepEqual(legacyLengths, ORACLE.legacy_function_lengths["decision-integrity"])
  assert.equal(legacy.SCHEMA_VERSION, "1.0.0")
  assert.deepEqual({ ...legacy.PRODUCER }, { name: "decision-integrity", version: "1.0.0" })
  assert.deepEqual([...legacy.GLOSSARY_STATUSES], ["accepted"])
  assert.deepEqual([...legacy.CANDIDATE_STATUSES], [
    "candidate",
    "proposed",
    "open",
    "draft",
    "unconfirmed",
  ])
  assert.deepEqual([...legacy.HYPOTHESIS_STATUSES], ["hypothesis"])

  const wrapperSource = readFileSync(WRAPPER_PATH, "utf8")
  const code = stripComments(wrapperSource)
    .split("\n")
    .filter((line) => line.trim() !== "")
    .join("\n")
  const sideEffectImport = 'import "./decision-integrity.mjs"'
  assert.ok(
    code.startsWith(`${sideEffectImport}\n`),
    "wrapper keeps the legacy decision-integrity module reachable",
  )
  const reexportCode = code.slice(`${sideEffectImport}\n`.length)
  assert.match(
    reexportCode,
    /^export \{\n[\s\S]*\n\} from "\.\.\/\.\.\/src\/capabilities\/decisions\/domain-projection\.ts"$/,
    "wrapper is one re-export statement with no implementation",
  )
  assert.doesNotMatch(reexportCode, /\b(?:import|function|class|const|let|var|async|await|new)\b/)
  assert.doesNotMatch(code, /[=`]|=>/)
  assert.doesNotMatch(code, /scripts\/lib/)
  const reexported = [...reexportCode.matchAll(/^\s*([A-Za-z0-9_]+),?$/gm)].map((match) => match[1])
  assert.deepEqual(reexported, EXPORT_NAMES)
  const imports = [...reexportCode.matchAll(/from\s+"([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(imports, ["../../src/capabilities/decisions/domain-projection.ts"])
})

test("frozen fixtures, existing tests, CLI, kernel parser and glossary hashes match the captured baseline", () => {
  for (const [relativePath, expected] of Object.entries(FROZEN_HASHES)) {
    assert.equal(sha256File(join(REPO, relativePath)), expected, relativePath)
  }
  const fixture = domainFixture()
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(fixture.item_cases.length, 11)
  assert.equal(fixture.domain_cases.length, 17)
  assert.equal(fixture.glossary_cases.length, 5)
  const decision = decisionFixture()
  assert.equal(decision.schema_version, "1.0.0")
  assert.equal(decision.decision_cases.length, 20)
  assert.equal(decision.glossary_term_cases.length, 9)
  assert.equal(decision.glossary_document_cases.length, 7)
  assert.equal(ORACLE.item_oracles.length, 11)
  assert.equal(ORACLE.domain_oracles.length, 17)
  assert.equal(ORACLE.glossary_oracles.length, 5)
  assert.equal(ORACLE.decision_glossary_oracles.length, 7)
  assert.equal(ORACLE.edge_oracles.length, 131)
  assert.equal(ORACLE.captured_from, "a861e84e5a306e20145ce708741d874dfbb77619")
  assert.equal(
    ORACLE.captured_from_file_sha256,
    "f87df6ecf6658eb3aabd31ee4034f92e3b08dd9e8ed50c93cab9fb6513ca2eda",
  )
  assert.equal(
    ORACLE.legacy_decision_integrity_sha256,
    "7576cca787ec6f34fd6aa51eb8905cd4081c6e645c3a366321e2232f2436d8dc",
  )
  assert.notEqual(sha256File(WRAPPER_PATH), ORACLE.captured_from_file_sha256)
  assert.notEqual(sha256File(DECISION_INTEGRITY_PATH), ORACLE.legacy_decision_integrity_sha256)
  assert.deepEqual(
    fixture.item_cases.map((item) => item.name),
    ORACLE.item_oracles.map((item) => item.name),
  )
  assert.deepEqual(
    fixture.domain_cases.map((item) => item.name),
    ORACLE.domain_oracles.map((item) => item.name),
  )
  assert.deepEqual(
    fixture.glossary_cases.map((item) => item.name),
    ORACLE.glossary_oracles.map((item) => item.name),
  )
  assert.deepEqual(
    decision.glossary_document_cases.map((item) => item.name),
    ORACLE.decision_glossary_oracles.map((item) => item.name),
  )
})

test("all 11 frozen item cases match the captured oracle and wrapper/typed parity", () => {
  for (const item of domainFixture().item_cases) {
    const oracle = ORACLE.item_oracles.find((entry) => entry.name === item.name)
    const before = clone(item.item)
    const fromWrapper = observe(() => wrapper.validateDomainItem(item.item))
    const fromTyped = observe(() => typed.validateDomainItem(item.item))
    assertExpected(oracle.expected, fromWrapper, `${item.name} wrapper`)
    assertExpected(oracle.expected, fromTyped, `${item.name} typed`)
    assert.equal(fromWrapper.json, fromTyped.json, `${item.name} parity`)
    assert.deepEqual(item.item, before, `${item.name} no mutation`)
    const parsed = JSON.parse(fromWrapper.json)
    assert.equal(parsed.ok, item.expected.ok, `${item.name}: ok`)
    const codes = parsed.findings.map((finding) => finding.code)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
  }
})

test("all 17 frozen domain cases match parse, validate and render oracles with wrapper/typed parity", () => {
  for (const item of domainFixture().domain_cases) {
    const oracle = ORACLE.domain_oracles.find((entry) => entry.name === item.name)
    const before = item.markdown
    const wrapperParsed = observe(() => wrapper.parseDomainMarkdown(item.markdown))
    const typedParsed = observe(() => typed.parseDomainMarkdown(item.markdown))
    assertExpected(oracle.parse, wrapperParsed, `${item.name} parse wrapper`)
    assertExpected(oracle.parse, typedParsed, `${item.name} parse typed`)
    assert.equal(wrapperParsed.json, typedParsed.json, `${item.name} parse parity`)
    const wrapperChecked = observe(() =>
      wrapper.validateDomainMarkdown(item.markdown, { consumer: item.consumer }),
    )
    const typedChecked = observe(() =>
      typed.validateDomainMarkdown(item.markdown, { consumer: item.consumer }),
    )
    assertExpected(oracle.validate, wrapperChecked, `${item.name} validate wrapper`)
    assertExpected(oracle.validate, typedChecked, `${item.name} validate typed`)
    assert.equal(wrapperChecked.json, typedChecked.json, `${item.name} validate parity`)
    const wrapperRendered = observe(() =>
      wrapper.renderDomainProjection(
        wrapper.validateDomainMarkdown(item.markdown, { consumer: item.consumer }),
      ),
    )
    const typedRendered = observe(() =>
      typed.renderDomainProjection(
        typed.validateDomainMarkdown(item.markdown, { consumer: item.consumer }),
      ),
    )
    assertExpected(oracle.render, wrapperRendered, `${item.name} render wrapper`)
    assertExpected(oracle.render, typedRendered, `${item.name} render typed`)
    assert.equal(wrapperRendered.json, typedRendered.json, `${item.name} render parity`)
    assert.equal(item.markdown, before, `${item.name} no mutation`)
    const checked = JSON.parse(wrapperChecked.json)
    assert.equal(checked.ok, item.expected.ok, `${item.name}: ok`)
    const codes = checked.findings.map((finding) => finding.code)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    if (checked.ok) {
      assert.equal(checked.projection.semantic_equivalence, "unknown")
      assert.match(checked.projection.source_digest, /^sha256:[a-f0-9]{64}$/)
      if (item.expected.counts) {
        for (const [key, count] of Object.entries(item.expected.counts)) {
          assert.equal(checked.projection[key].length, count, `${item.name}.${key}`)
        }
      }
    } else {
      assert.equal(checked.projection, null)
    }
  }
})

test("frozen glossary cases, decision glossary fixtures and the accepted glossary match captured oracles", () => {
  for (const item of domainFixture().glossary_cases) {
    const oracle = ORACLE.glossary_oracles.find((entry) => entry.name === item.name)
    const before = item.markdown
    const wrapperProjected = observe(() => wrapper.projectGlossaryTerms(item.markdown, item.options))
    const typedProjected = observe(() => typed.projectGlossaryTerms(item.markdown, item.options))
    assertExpected(oracle.project, wrapperProjected, `${item.name} project wrapper`)
    assertExpected(oracle.project, typedProjected, `${item.name} project typed`)
    assert.equal(wrapperProjected.json, typedProjected.json, `${item.name} project parity`)
    const wrapperRendered = observe(() =>
      wrapper.renderDomainProjection(wrapper.projectGlossaryTerms(item.markdown, item.options)),
    )
    const typedRendered = observe(() =>
      typed.renderDomainProjection(typed.projectGlossaryTerms(item.markdown, item.options)),
    )
    assertExpected(oracle.render, wrapperRendered, `${item.name} render wrapper`)
    assertExpected(oracle.render, typedRendered, `${item.name} render typed`)
    assert.equal(wrapperRendered.json, typedRendered.json, `${item.name} render parity`)
    const legacyParsed = observe(() => legacy.parseGlossary(item.markdown))
    const typedParsed = observe(() => glossary.parseGlossary(item.markdown))
    assertExpected(oracle.parse, legacyParsed, `${item.name} parse legacy`)
    assertExpected(oracle.parse, typedParsed, `${item.name} parse typed`)
    assert.equal(legacyParsed.json, typedParsed.json, `${item.name} parse parity`)
    const legacyChecked = observe(() => legacy.validateGlossaryDocument(item.markdown))
    const typedChecked = observe(() => glossary.validateGlossaryDocument(item.markdown))
    assertExpected(oracle.validate, legacyChecked, `${item.name} validate legacy`)
    assertExpected(oracle.validate, typedChecked, `${item.name} validate typed`)
    assert.equal(legacyChecked.json, typedChecked.json, `${item.name} validate parity`)
    assert.equal(item.markdown, before, `${item.name} no mutation`)
    const projected = JSON.parse(wrapperProjected.json)
    assert.equal(projected.ok, item.expected.ok, `${item.name}: ok`)
    const codes = projected.findings.map((finding) => finding.code)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    if (projected.ok) assert.equal(projected.projection.terms.length, item.expected.terms)
  }
  for (const item of decisionFixture().glossary_document_cases) {
    const oracle = ORACLE.decision_glossary_oracles.find((entry) => entry.name === item.name)
    const before = item.markdown
    const legacyParsed = observe(() => legacy.parseGlossary(item.markdown))
    const typedParsed = observe(() => glossary.parseGlossary(item.markdown))
    assertExpected(oracle.parse, legacyParsed, `${item.name} parse legacy`)
    assertExpected(oracle.parse, typedParsed, `${item.name} parse typed`)
    assert.equal(legacyParsed.json, typedParsed.json, `${item.name} parse parity`)
    const legacyChecked = observe(() => legacy.validateGlossaryDocument(item.markdown))
    const typedChecked = observe(() => glossary.validateGlossaryDocument(item.markdown))
    assertExpected(oracle.validate, legacyChecked, `${item.name} validate legacy`)
    assertExpected(oracle.validate, typedChecked, `${item.name} validate typed`)
    assert.equal(legacyChecked.json, typedChecked.json, `${item.name} validate parity`)
    assert.equal(item.markdown, before, `${item.name} no mutation`)
    const checked = JSON.parse(legacyChecked.json)
    assert.equal(checked.ok, item.expected.ok, `${item.name}: ok`)
    const codes = checked.findings.map((finding) => finding.code)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
  }
  const docsGlossary = readFileSync(join(REPO, "docs/glossary.md"), "utf8")
  const legacyGlossary = legacy.parseGlossary(docsGlossary)
  const typedGlossary = glossary.parseGlossary(docsGlossary)
  assert.equal(legacyGlossary.length, ORACLE.docs_glossary.parse_count)
  assert.equal(typedGlossary.length, 58)
  assert.equal(sha256Text(JSON.stringify(legacyGlossary)), ORACLE.docs_glossary.parse_sha256)
  assert.equal(sha256Text(JSON.stringify(typedGlossary)), ORACLE.docs_glossary.parse_sha256)
  const legacyReport = legacy.validateGlossaryDocument(docsGlossary)
  const typedReport = glossary.validateGlossaryDocument(docsGlossary)
  assert.equal(legacyReport.ok, ORACLE.docs_glossary.validate_ok)
  assert.equal(legacyReport.findings.length, ORACLE.docs_glossary.validate_findings)
  assert.equal(legacyReport.terms.length, 58)
  assert.equal(sha256Text(JSON.stringify(legacyReport)), ORACLE.docs_glossary.validate_sha256)
  assert.equal(sha256Text(JSON.stringify(typedReport)), ORACLE.docs_glossary.validate_sha256)
  const wrapperProjected = observe(() =>
    wrapper.projectGlossaryTerms(docsGlossary, {
      consumer: "groom-backlog",
      confirmed_by: "Peritia project glossary",
      source: "docs/glossary.md",
    }),
  )
  const typedProjected = observe(() =>
    typed.projectGlossaryTerms(docsGlossary, {
      consumer: "groom-backlog",
      confirmed_by: "Peritia project glossary",
      source: "docs/glossary.md",
    }),
  )
  assert.equal(wrapperProjected.json, typedProjected.json, "accepted glossary projection parity")
  const projected = JSON.parse(wrapperProjected.json)
  assert.equal(projected.ok, true)
  assert.equal(projected.projection.terms.length, 58)
  assert.equal(projected.projection.semantic_equivalence, "unknown")
  assert.equal(readFileSync(join(REPO, "docs/glossary.md"), "utf8"), docsGlossary)
})

test("captured malformed, edge, throw and renderer cases match both compatibility paths and typed owners", () => {
  for (const entry of ORACLE.edge_oracles) {
    assert.ok(DOMAIN_TARGETS.has(entry.target) || GLOSSARY_TARGETS.has(entry.target))
    const domainCase = DOMAIN_TARGETS.has(entry.target)
    const leftTarget = domainCase ? wrapper : legacy
    const rightTarget = domainCase ? typed : glossary
    const leftArgs = entry.args.map(revive)
    const rightArgs = entry.args.map(revive)
    const leftBefore = structuredClone(leftArgs)
    const rightBefore = structuredClone(rightArgs)
    const fromLeft = observe(() => invoke(leftTarget, entry, leftArgs))
    const fromRight = observe(() => invoke(rightTarget, entry, rightArgs))
    assertExpected(entry.expected, fromLeft, `${entry.name} compatibility path`)
    assertExpected(entry.expected, fromRight, `${entry.name} typed owner`)
    assert.equal(outcomeKey(fromLeft), outcomeKey(fromRight), `${entry.name} parity`)
    assert.deepEqual(leftArgs, leftBefore, `${entry.name} compatibility path no mutation`)
    assert.deepEqual(rightArgs, rightBefore, `${entry.name} typed owner no mutation`)
  }
})

test("repeated invocation is deterministic across frozen and captured edge inputs", () => {
  for (const item of domainFixture().item_cases) {
    const first = observe(() => wrapper.validateDomainItem(item.item))
    const second = observe(() => typed.validateDomainItem(item.item))
    assert.equal(outcomeKey(first), outcomeKey(second), `${item.name} item determinism`)
  }
  for (const item of domainFixture().domain_cases) {
    const first = observe(() => wrapper.validateDomainMarkdown(item.markdown, { consumer: item.consumer }))
    const second = observe(() => typed.validateDomainMarkdown(item.markdown, { consumer: item.consumer }))
    assert.equal(outcomeKey(first), outcomeKey(second), `${item.name} domain determinism`)
  }
  for (const item of domainFixture().glossary_cases) {
    const first = observe(() => wrapper.projectGlossaryTerms(item.markdown, item.options))
    const second = observe(() => typed.projectGlossaryTerms(item.markdown, item.options))
    assert.equal(outcomeKey(first), outcomeKey(second), `${item.name} glossary determinism`)
  }
  for (const entry of ORACLE.edge_oracles) {
    const domainCase = DOMAIN_TARGETS.has(entry.target)
    const firstTarget = domainCase ? wrapper : legacy
    const secondTarget = domainCase ? typed : glossary
    const first = observe(() => invoke(firstTarget, entry, entry.args.map(revive)))
    const second = observe(() => invoke(secondTarget, entry, entry.args.map(revive)))
    assert.equal(outcomeKey(first), outcomeKey(second), `${entry.name} edge determinism`)
  }
})

test("deliberate oracle drift is rejected by the evidence comparator", () => {
  const item = domainFixture().item_cases[0]
  const oracle = ORACLE.item_oracles.find((entry) => entry.name === item.name)
  const actual = observe(() => wrapper.validateDomainItem(item.item))
  assert.doesNotThrow(() => assertExpected(oracle.expected, actual, item.name))
  assert.throws(
    () => assertExpected({ ...oracle.expected, json: `${oracle.expected.json}drift` }, actual, item.name),
    /oracle drift for valid-term: json/,
  )
  assert.throws(
    () => assertExpected({ throws: "TypeError: drift" }, actual, item.name),
    /oracle drift for valid-term: expected throw/,
  )
  const domainCase = domainFixture().domain_cases[0]
  const renderOracle = ORACLE.domain_oracles.find((entry) => entry.name === domainCase.name).render
  const rendered = observe(() =>
    wrapper.renderDomainProjection(wrapper.validateDomainMarkdown(domainCase.markdown)),
  )
  assert.doesNotThrow(() => assertExpected(renderOracle, rendered, domainCase.name))
  assert.throws(
    () => assertExpected({ ...renderOracle, text: `${renderOracle.text}drift` }, rendered, domainCase.name),
    /oracle drift for valid-full: text/,
  )
})

test("typed owners are pure: allowed imports only, acyclic, effect-free and free of forbidden tokens", () => {
  const domainSource = readFileSync(DOMAIN_TYPED_PATH, "utf8")
  const glossarySource = readFileSync(GLOSSARY_TYPED_PATH, "utf8")
  const domainCode = stripComments(domainSource)
  const glossaryCode = stripComments(glossarySource)
  const domainSpecifiers = [...domainCode.matchAll(/import\s+[^;]*?from\s+"([^"]+)"/g)].map(
    (match) => match[1],
  )
  assert.deepEqual(domainSpecifiers.slice().sort(), [
    "../../kernel/contracts/markdown.ts",
    "./glossary.ts",
    "node:crypto",
  ])
  const glossarySpecifiers = [...glossaryCode.matchAll(/import\s+[^;]*?from\s+"([^"]+)"/g)].map(
    (match) => match[1],
  )
  assert.deepEqual(glossarySpecifiers, [])
  for (const code of [domainCode, glossaryCode]) {
    assert.doesNotMatch(code, /\bimport\s*\(/)
    assert.doesNotMatch(code, /\brequire\s*\(/)
    assert.doesNotMatch(code, /scripts\/lib/)
  }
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
  for (const code of [domainCode, glossaryCode]) {
    for (const pattern of forbiddenEffects) {
      assert.doesNotMatch(code, pattern, `forbidden effect ${pattern}`)
    }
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
    for (const [label, source] of [
      ["domain code", domainCode],
      ["domain source", domainSource],
      ["glossary code", glossaryCode],
      ["glossary source", glossarySource],
    ]) {
      assert.doesNotMatch(source, pattern, `forbidden token ${pattern} in ${label}`)
    }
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
  visit(DOMAIN_TYPED_PATH, [])
  visit(GLOSSARY_TYPED_PATH, [])
  assert.deepEqual(
    [...visited].sort(),
    [
      GLOSSARY_TYPED_PATH,
      DOMAIN_TYPED_PATH,
      join(REPO, "src/kernel/contracts/markdown.ts"),
    ].sort(),
  )

  const decisionSource = readFileSync(DECISION_INTEGRITY_PATH, "utf8")
  assert.match(
    decisionSource,
    /export \{ parseGlossary, validateGlossaryDocument \} from "\.\.\/\.\.\/src\/capabilities\/decisions\/glossary\.ts"/,
  )
  assert.doesNotMatch(decisionSource, /function parseGlossary\b/)
  assert.doesNotMatch(decisionSource, /function validateGlossaryDocument\b/)
  const decisionImports = [...stripComments(decisionSource).matchAll(/from\s+"([^"]+)"/g)].map(
    (match) => match[1],
  )
  assert.deepEqual(decisionImports, ["../../src/capabilities/decisions/glossary.ts"])
  assert.doesNotMatch(decisionSource, /node:fs|writeFile|appendFile|node:http|node:https|\bfetch\s*\(|Date\.now|--model/)
  assert.doesNotMatch(
    readFileSync(WRAPPER_PATH, "utf8"),
    /writeFile|appendFile|node:http|node:https|\bfetch\s*\(|--model|Date\.now/,
  )
})

test("read-only CLI JSON and text output match the typed owners without writes", () => {
  const dir = mkdtempSync(join(tmpdir(), "domain-projection-typed-"))
  try {
    const env = { ...process.env, LC_ALL: "C", TZ: "UTC" }
    const domainItem = domainFixture().domain_cases.find((entry) => entry.name === "valid-full")
    const domainPath = join(dir, "retention.md")
    writeFileSync(domainPath, domainItem.markdown)
    const domainBefore = readFileSync(domainPath, "utf8")
    const domainJson = spawnSync(
      process.execPath,
      [CLI_PATH, "--domain", domainPath, "--consumer", "groom-backlog", "--json"],
      { cwd: dir, encoding: "utf8", env },
    )
    assert.equal(domainJson.status, 0, domainJson.stderr)
    const expectedDomain = typed.validateDomainMarkdown(domainItem.markdown, {
      consumer: "groom-backlog",
    })
    assert.equal(JSON.stringify(JSON.parse(domainJson.stdout)), JSON.stringify(expectedDomain))
    const domainText = spawnSync(
      process.execPath,
      [CLI_PATH, "--domain", domainPath, "--consumer", "groom-backlog"],
      { cwd: dir, encoding: "utf8", env },
    )
    assert.equal(domainText.status, 0, domainText.stderr)
    assert.equal(domainText.stdout, typed.renderDomainProjection(expectedDomain))
    const candidate = domainFixture().domain_cases.find((entry) => entry.name === "candidate-item")
    const candidatePath = join(dir, "candidate.md")
    writeFileSync(candidatePath, candidate.markdown)
    const candidateRun = spawnSync(process.execPath, [CLI_PATH, "--domain", candidatePath], {
      cwd: dir,
      encoding: "utf8",
      env,
    })
    assert.equal(candidateRun.status, 1)
    assert.equal(
      candidateRun.stdout,
      typed.renderDomainProjection(
        typed.validateDomainMarkdown(candidate.markdown, { consumer: null }),
      ),
    )
    const glossaryItem = domainFixture().glossary_cases.find((entry) => entry.name === "valid-glossary")
    const glossaryPath = join(dir, "glossary.md")
    writeFileSync(glossaryPath, glossaryItem.markdown)
    const glossaryBefore = readFileSync(glossaryPath, "utf8")
    const options = {
      consumer: "groom-backlog",
      confirmed_by: "project glossary",
      source: "docs/glossary.md",
    }
    const glossaryJson = spawnSync(
      process.execPath,
      [
        CLI_PATH,
        "--glossary",
        glossaryPath,
        "--consumer",
        options.consumer,
        "--confirmed-by",
        options.confirmed_by,
        "--source",
        options.source,
        "--json",
      ],
      { cwd: dir, encoding: "utf8", env },
    )
    assert.equal(glossaryJson.status, 0, glossaryJson.stderr)
    const expectedGlossary = typed.projectGlossaryTerms(glossaryItem.markdown, options)
    assert.equal(JSON.stringify(JSON.parse(glossaryJson.stdout)), JSON.stringify(expectedGlossary))
    const glossaryText = spawnSync(
      process.execPath,
      [
        CLI_PATH,
        "--glossary",
        glossaryPath,
        "--consumer",
        options.consumer,
        "--confirmed-by",
        options.confirmed_by,
        "--source",
        options.source,
      ],
      { cwd: dir, encoding: "utf8", env },
    )
    assert.equal(glossaryText.status, 0, glossaryText.stderr)
    assert.equal(glossaryText.stdout, typed.renderDomainProjection(expectedGlossary))
    assert.equal(readFileSync(domainPath, "utf8"), domainBefore)
    assert.equal(readFileSync(glossaryPath, "utf8"), glossaryBefore)
    assert.deepEqual(readdirSync(dir).sort(), ["candidate.md", "glossary.md", "retention.md"])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
