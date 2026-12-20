import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { spawn, spawnSync } from "node:child_process"
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { setTimeout as delay } from "node:timers/promises"
import boundaryConfig from "../../.dependency-cruiser.mjs"
import * as activation from "../../src/capabilities/profiles/activation.ts"
import { resolveCapabilityProfile } from "../../src/capabilities/profiles/resolver.ts"
import * as activationIo from "./activation-io.mjs"

// SPEC-0199 model-free independent differential/parity oracle for the typed
// activation effect adapters and the `scripts/lib/activation-io.mjs`
// compatibility facade.
//
// Independent oracles: (1) a test-owned project/skills/index observer and
// canonical-JSON SHA-256 digest implementation that recomputes the v1 wire
// digests and compares the fresh plan digest to the pure resolver directly;
// (2) a test-owned filesystem snapshot; (3) frozen normalized exit/stdout/
// stderr/JSON/artifact/filesystem snapshots recorded from an old-vs-new run
// against the base commit, not generated from the adapter under test. Fault
// cases use isolated OS-temp fixtures, public hooks, pinned local
// dependency-cruiser, and real Node subprocesses for interruption/concurrency;
// every temp tree is removed and cleanup is asserted. No network, npx, model
// call or repository write is used.

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const FIXED = "2026-12-18T00:00:00.000Z"
const ROLLBACK_FIXED = "2026-12-18T00:00:01.000Z"
const SKILL_IDS = ["find-blind-spots", "implement-from-prompt", "review-code"]
const HOST_ROOTS = [".opencode/skills", ".github/skills", ".claude/skills"]

// Frozen normalized snapshots from the old/base-vs-new differential run.
// Kept inline so permanent CI never needs git history or fetch-depth > 1.
const EXPECTED = {
  "plan.exit": 0,
  "plan.signal": null,
  "plan.stderr": "",
  "plan.stdout": {
    "version": 1,
    "profile": {
      "name": "parity",
      "composed": [
        "core",
        "parity"
      ]
    },
    "hosts": [
      {
        "host": "opencode",
        "label": "OpenCode",
        "supported": true,
        "root": ".opencode/skills",
        "priority": 1
      }
    ],
    "skills": [
      {
        "id": "find-blind-spots",
        "installed": false,
        "enabled": true,
        "discoverable": true,
        "ready": true,
        "required": false,
        "enforced": false,
        "visibility": "enabled",
        "requiredGates": [],
        "pin": {
          "expected": null,
          "status": "none"
        },
        "dependencies": [],
        "hosts": [
          {
            "host": "opencode",
            "root": ".opencode/skills",
            "target": ".opencode/skills/find-blind-spots",
            "installed": false,
            "discoverable": true,
            "action": "create-link",
            "reason": "target missing; link planned"
          }
        ]
      },
      {
        "id": "implement-from-prompt",
        "installed": false,
        "enabled": true,
        "discoverable": true,
        "ready": true,
        "required": false,
        "enforced": false,
        "visibility": "enabled",
        "requiredGates": [],
        "pin": {
          "expected": null,
          "status": "none"
        },
        "dependencies": [],
        "hosts": [
          {
            "host": "opencode",
            "root": ".opencode/skills",
            "target": ".opencode/skills/implement-from-prompt",
            "installed": false,
            "discoverable": true,
            "action": "create-link",
            "reason": "target missing; link planned"
          }
        ]
      },
      {
        "id": "review-code",
        "installed": false,
        "enabled": true,
        "discoverable": true,
        "ready": true,
        "required": false,
        "enforced": false,
        "visibility": "enabled",
        "requiredGates": [],
        "pin": {
          "expected": null,
          "status": "none"
        },
        "dependencies": [],
        "hosts": [
          {
            "host": "opencode",
            "root": ".opencode/skills",
            "target": ".opencode/skills/review-code",
            "installed": false,
            "discoverable": true,
            "action": "create-link",
            "reason": "target missing; link planned"
          }
        ]
      }
    ],
    "required": [],
    "plan": {
      "operations": [
        {
          "action": "create-link",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "target": ".opencode/skills/find-blind-spots",
          "source": "<temp>/skills/find-blind-spots",
          "reason": "target missing; link planned"
        },
        {
          "action": "create-link",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "target": ".opencode/skills/implement-from-prompt",
          "source": "<temp>/skills/implement-from-prompt",
          "reason": "target missing; link planned"
        },
        {
          "action": "create-link",
          "host": "opencode",
          "skillId": "review-code",
          "target": ".opencode/skills/review-code",
          "source": "<temp>/skills/review-code",
          "reason": "target missing; link planned"
        }
      ],
      "summary": {
        "createLink": 3,
        "replaceManaged": 0,
        "skip": 0,
        "preserve": 0,
        "conflict": 0
      }
    },
    "shadows": [],
    "diagnostics": [],
    "readiness": {
      "ready": true,
      "blocking": false,
      "requiredSatisfied": true
    },
    "digest": "<sha256>"
  },
  "doctorFresh.activation": {
    "status": "inactive",
    "active": false,
    "summary": "status=inactive journal-incomplete=no targets=0 affected=0",
    "journal": {
      "exists": false,
      "phase": null,
      "incomplete": false,
      "recoveryRequired": false,
      "planDigest": null,
      "digest": null,
      "error": null
    },
    "receipt": {
      "exists": false,
      "status": null,
      "planDigest": null,
      "digest": null,
      "verifiedRecovery": false,
      "recoveryOutcome": null,
      "error": null
    },
    "backup": {
      "exists": false,
      "planDigest": null,
      "digest": null,
      "error": null
    },
    "targets": [],
    "affectedTargets": [],
    "errors": [],
    "nextSteps": [
      "No activation state exists; run peritia activation plan --project <project> before applying."
    ],
    "readOnly": true
  },
  "apply.exit": 0,
  "apply.signal": null,
  "apply.stderr": "",
  "apply.stdout": {
    "command": "activation apply",
    "status": "applied",
    "ok": true,
    "project": "<temp>/project",
    "profile": "<temp>/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": "<sha256>",
    "postimageDigest": "<sha256>",
    "operations": [
      {
        "action": "create-link",
        "outcome": "created",
        "host": "opencode",
        "skillId": "find-blind-spots",
        "target": ".opencode/skills/find-blind-spots",
        "source": "<temp>/skills/find-blind-spots",
        "reason": "target missing; link planned"
      },
      {
        "action": "create-link",
        "outcome": "created",
        "host": "opencode",
        "skillId": "implement-from-prompt",
        "target": ".opencode/skills/implement-from-prompt",
        "source": "<temp>/skills/implement-from-prompt",
        "reason": "target missing; link planned"
      },
      {
        "action": "create-link",
        "outcome": "created",
        "host": "opencode",
        "skillId": "review-code",
        "target": ".opencode/skills/review-code",
        "source": "<temp>/skills/review-code",
        "reason": "target missing; link planned"
      }
    ],
    "summary": {
      "created": 3,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [],
    "message": "applied 3 project-local managed link(s)"
  },
  "apply.filesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".opencode/skills/find-blind-spots",
      "symlink",
      "<temp>/skills/find-blind-spots"
    ],
    [
      ".opencode/skills/implement-from-prompt",
      "symlink",
      "<temp>/skills/implement-from-prompt"
    ],
    [
      ".opencode/skills/review-code",
      "symlink",
      "<temp>/skills/review-code"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "apply.artifacts": {
    "backup": {
      "kind": "activation-backup",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        }
      ],
      "digest": "<sha256>"
    },
    "receipt": {
      "kind": "activation-receipt",
      "version": "1.0.0",
      "status": "applied",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "operations": [
        {
          "action": "create-link",
          "outcome": "created",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "target": ".opencode/skills/find-blind-spots",
          "source": "<temp>/skills/find-blind-spots",
          "reason": "target missing; link planned"
        },
        {
          "action": "create-link",
          "outcome": "created",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "target": ".opencode/skills/implement-from-prompt",
          "source": "<temp>/skills/implement-from-prompt",
          "reason": "target missing; link planned"
        },
        {
          "action": "create-link",
          "outcome": "created",
          "host": "opencode",
          "skillId": "review-code",
          "target": ".opencode/skills/review-code",
          "source": "<temp>/skills/review-code",
          "reason": "target missing; link planned"
        }
      ],
      "summary": {
        "created": 3,
        "replaced": 0,
        "skipped": 0,
        "preserved": 0
      },
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "rollback": null,
      "error": null,
      "digest": "<sha256>"
    },
    "journal": {
      "kind": "activation-journal",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "phase": "applied",
      "operations": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      ],
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "previous": {
        "receipt": null,
        "backup": null
      },
      "digest": "<sha256>"
    }
  },
  "repeatApply.exit": 0,
  "repeatApply.signal": null,
  "repeatApply.stderr": "",
  "repeatApply.stdout": {
    "command": "activation apply",
    "status": "noop",
    "ok": true,
    "project": "<temp>/project",
    "profile": "<temp>/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": null,
    "postimageDigest": "<sha256>",
    "operations": [
      {
        "action": "create-link",
        "outcome": "created",
        "host": "opencode",
        "skillId": "find-blind-spots",
        "target": ".opencode/skills/find-blind-spots",
        "source": "<temp>/skills/find-blind-spots",
        "reason": "target missing; link planned"
      },
      {
        "action": "create-link",
        "outcome": "created",
        "host": "opencode",
        "skillId": "implement-from-prompt",
        "target": ".opencode/skills/implement-from-prompt",
        "source": "<temp>/skills/implement-from-prompt",
        "reason": "target missing; link planned"
      },
      {
        "action": "create-link",
        "outcome": "created",
        "host": "opencode",
        "skillId": "review-code",
        "target": ".opencode/skills/review-code",
        "source": "<temp>/skills/review-code",
        "reason": "target missing; link planned"
      }
    ],
    "summary": {
      "created": 3,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [],
    "message": "already applied with matching postimage; no changes"
  },
  "doctorApplied.activation": {
    "status": "applied",
    "active": false,
    "summary": "status=applied journal-phase=applied journal-incomplete=no receipt-status=applied targets=3 affected=0",
    "journal": {
      "exists": true,
      "phase": "applied",
      "incomplete": false,
      "recoveryRequired": false,
      "planDigest": "<sha256>",
      "digest": "<sha256>",
      "error": null
    },
    "receipt": {
      "exists": true,
      "status": "applied",
      "planDigest": "<sha256>",
      "digest": "<sha256>",
      "verifiedRecovery": false,
      "recoveryOutcome": null,
      "error": null
    },
    "backup": {
      "exists": true,
      "planDigest": "<sha256>",
      "digest": "<sha256>",
      "error": null
    },
    "targets": [
      {
        "target": ".opencode/skills/find-blind-spots",
        "observed": {
          "kind": "symlink",
          "target": "<temp>/skills/find-blind-spots"
        },
        "expectedPreimage": {
          "kind": "absent"
        },
        "expectedPostimage": {
          "kind": "symlink",
          "target": "<temp>/skills/find-blind-spots"
        },
        "state": "applied-postimage",
        "verified": true,
        "error": null
      },
      {
        "target": ".opencode/skills/implement-from-prompt",
        "observed": {
          "kind": "symlink",
          "target": "<temp>/skills/implement-from-prompt"
        },
        "expectedPreimage": {
          "kind": "absent"
        },
        "expectedPostimage": {
          "kind": "symlink",
          "target": "<temp>/skills/implement-from-prompt"
        },
        "state": "applied-postimage",
        "verified": true,
        "error": null
      },
      {
        "target": ".opencode/skills/review-code",
        "observed": {
          "kind": "symlink",
          "target": "<temp>/skills/review-code"
        },
        "expectedPreimage": {
          "kind": "absent"
        },
        "expectedPostimage": {
          "kind": "symlink",
          "target": "<temp>/skills/review-code"
        },
        "state": "applied-postimage",
        "verified": true,
        "error": null
      }
    ],
    "affectedTargets": [],
    "errors": [],
    "nextSteps": [
      "Activation is applied; run peritia activation rollback --project <project> when you want to restore recorded preimages."
    ],
    "readOnly": true
  },
  "rollback.exit": 0,
  "rollback.signal": null,
  "rollback.stderr": "",
  "rollback.stdout": {
    "command": "activation rollback",
    "status": "rolled_back",
    "ok": true,
    "project": "<temp>/project",
    "planDigest": "<sha256>",
    "computedPlanDigest": null,
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": "<sha256>",
    "postimageDigest": "<sha256>",
    "rollbackPostimageDigest": "<sha256>",
    "operations": [
      {
        "target": ".opencode/skills/find-blind-spots",
        "host": "opencode",
        "skillId": "find-blind-spots",
        "action": "create-link",
        "source": "<temp>/skills/find-blind-spots",
        "outcome": "removed"
      },
      {
        "target": ".opencode/skills/implement-from-prompt",
        "host": "opencode",
        "skillId": "implement-from-prompt",
        "action": "create-link",
        "source": "<temp>/skills/implement-from-prompt",
        "outcome": "removed"
      },
      {
        "target": ".opencode/skills/review-code",
        "host": "opencode",
        "skillId": "review-code",
        "action": "create-link",
        "source": "<temp>/skills/review-code",
        "outcome": "removed"
      }
    ],
    "summary": {
      "created": 3,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [],
    "message": "rolled back 3 applied managed target(s)"
  },
  "rollback.filesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "rollback.artifacts": {
    "backup": {
      "kind": "activation-backup",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        }
      ],
      "digest": "<sha256>"
    },
    "receipt": {
      "kind": "activation-receipt",
      "version": "1.0.0",
      "status": "rolled_back",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "operations": [
        {
          "action": "create-link",
          "outcome": "created",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "target": ".opencode/skills/find-blind-spots",
          "source": "<temp>/skills/find-blind-spots",
          "reason": "target missing; link planned"
        },
        {
          "action": "create-link",
          "outcome": "created",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "target": ".opencode/skills/implement-from-prompt",
          "source": "<temp>/skills/implement-from-prompt",
          "reason": "target missing; link planned"
        },
        {
          "action": "create-link",
          "outcome": "created",
          "host": "opencode",
          "skillId": "review-code",
          "target": ".opencode/skills/review-code",
          "source": "<temp>/skills/review-code",
          "reason": "target missing; link planned"
        }
      ],
      "summary": {
        "created": 3,
        "replaced": 0,
        "skipped": 0,
        "preserved": 0
      },
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "rollback": {
        "createdAt": "2026-12-18T00:00:01.000Z",
        "operations": [
          {
            "target": ".opencode/skills/find-blind-spots",
            "host": "opencode",
            "skillId": "find-blind-spots",
            "action": "create-link",
            "source": "<temp>/skills/find-blind-spots",
            "outcome": "removed"
          },
          {
            "target": ".opencode/skills/implement-from-prompt",
            "host": "opencode",
            "skillId": "implement-from-prompt",
            "action": "create-link",
            "source": "<temp>/skills/implement-from-prompt",
            "outcome": "removed"
          },
          {
            "target": ".opencode/skills/review-code",
            "host": "opencode",
            "skillId": "review-code",
            "action": "create-link",
            "source": "<temp>/skills/review-code",
            "outcome": "removed"
          }
        ],
        "postimage": {
          "targets": {
            ".opencode/skills/find-blind-spots": {
              "kind": "missing"
            },
            ".opencode/skills/implement-from-prompt": {
              "kind": "missing"
            },
            ".opencode/skills/review-code": {
              "kind": "missing"
            }
          }
        },
        "postimageDigest": "<sha256>"
      },
      "error": null,
      "digest": "<sha256>"
    },
    "journal": {
      "kind": "activation-journal",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:01.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "phase": "rolled-back",
      "operations": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      ],
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "previous": {
        "receipt": null,
        "backup": null
      },
      "digest": "<sha256>"
    }
  },
  "repeatRollback.exit": 0,
  "repeatRollback.signal": null,
  "repeatRollback.stderr": "",
  "repeatRollback.stdout": {
    "command": "activation rollback",
    "status": "noop",
    "ok": true,
    "project": "<temp>/project",
    "planDigest": "<sha256>",
    "computedPlanDigest": null,
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": null,
    "postimageDigest": "<sha256>",
    "rollbackPostimageDigest": "<sha256>",
    "operations": [
      {
        "target": ".opencode/skills/find-blind-spots",
        "host": "opencode",
        "skillId": "find-blind-spots",
        "action": "create-link",
        "source": "<temp>/skills/find-blind-spots",
        "outcome": "removed"
      },
      {
        "target": ".opencode/skills/implement-from-prompt",
        "host": "opencode",
        "skillId": "implement-from-prompt",
        "action": "create-link",
        "source": "<temp>/skills/implement-from-prompt",
        "outcome": "removed"
      },
      {
        "target": ".opencode/skills/review-code",
        "host": "opencode",
        "skillId": "review-code",
        "action": "create-link",
        "source": "<temp>/skills/review-code",
        "outcome": "removed"
      }
    ],
    "summary": {
      "created": 3,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [],
    "message": "already rolled back with matching restored preimage; no changes"
  },
  "refusedApply.exit": 1,
  "refusedApply.signal": null,
  "refusedApply.stderr": "",
  "refusedApply.stdout": {
    "command": "activation apply",
    "status": "refused",
    "ok": false,
    "project": "<temp>/refused/project",
    "profile": "<temp>/refused/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": null,
    "receiptDigest": null,
    "journalDigest": null,
    "postimageDigest": null,
    "operations": [],
    "summary": {
      "created": 0,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "plan-digest-mismatch",
        "severity": "error",
        "message": "plan digest <sha256> does not match current resolution digest <sha256>",
        "subject": null
      }
    ],
    "message": "refused: approval or plan validation failed; no files were changed"
  },
  "refusedNoYes.exit": 1,
  "refusedNoYes.signal": null,
  "refusedNoYes.stderr": "",
  "refusedNoYes.stdout": {
    "command": "activation apply",
    "status": "refused",
    "ok": false,
    "project": "<temp>/refused/project",
    "profile": "<temp>/refused/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": false
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": null,
    "receiptDigest": null,
    "journalDigest": null,
    "postimageDigest": null,
    "operations": [],
    "summary": {
      "created": 0,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "approval-not-confirmed",
        "severity": "error",
        "message": "apply requires explicit --yes approval",
        "subject": null
      }
    ],
    "message": "refused: approval or plan validation failed; no files were changed"
  },
  "refusedRollbackMissingReceipt.exit": 1,
  "refusedRollbackMissingReceipt.signal": null,
  "refusedRollbackMissingReceipt.stderr": "",
  "refusedRollbackMissingReceipt.stdout": {
    "command": "activation rollback",
    "status": "refused",
    "ok": false,
    "project": "<temp>/refused/project",
    "planDigest": null,
    "computedPlanDigest": null,
    "approval": null,
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": null,
    "receiptDigest": null,
    "journalDigest": null,
    "postimageDigest": null,
    "rollbackPostimageDigest": null,
    "operations": [],
    "summary": null,
    "diagnostics": [
      {
        "code": "receipt-missing",
        "severity": "error",
        "message": "no activation receipt at .peritia/activation/receipt.json; nothing was applied",
        "subject": null
      }
    ],
    "message": "refused: missing activation receipt; no files were changed"
  },
  "unmanagedPlan.exit": 0,
  "unmanagedPlan.signal": null,
  "unmanagedPlan.stderr": "",
  "unmanagedPlan.stdout": {
    "version": 1,
    "profile": {
      "name": "parity",
      "composed": [
        "core",
        "parity"
      ]
    },
    "hosts": [
      {
        "host": "opencode",
        "label": "OpenCode",
        "supported": true,
        "root": ".opencode/skills",
        "priority": 1
      }
    ],
    "skills": [
      {
        "id": "find-blind-spots",
        "installed": true,
        "enabled": true,
        "discoverable": true,
        "ready": true,
        "required": false,
        "enforced": false,
        "visibility": "enabled",
        "requiredGates": [],
        "pin": {
          "expected": null,
          "status": "none"
        },
        "dependencies": [],
        "hosts": [
          {
            "host": "opencode",
            "root": ".opencode/skills",
            "target": ".opencode/skills/find-blind-spots",
            "installed": true,
            "discoverable": true,
            "action": "preserve",
            "reason": "existing skill directory preserved (unmanaged)"
          }
        ]
      },
      {
        "id": "implement-from-prompt",
        "installed": false,
        "enabled": true,
        "discoverable": true,
        "ready": true,
        "required": false,
        "enforced": false,
        "visibility": "enabled",
        "requiredGates": [],
        "pin": {
          "expected": null,
          "status": "none"
        },
        "dependencies": [],
        "hosts": [
          {
            "host": "opencode",
            "root": ".opencode/skills",
            "target": ".opencode/skills/implement-from-prompt",
            "installed": false,
            "discoverable": true,
            "action": "create-link",
            "reason": "target missing; link planned"
          }
        ]
      },
      {
        "id": "review-code",
        "installed": false,
        "enabled": true,
        "discoverable": true,
        "ready": true,
        "required": false,
        "enforced": false,
        "visibility": "enabled",
        "requiredGates": [],
        "pin": {
          "expected": null,
          "status": "none"
        },
        "dependencies": [],
        "hosts": [
          {
            "host": "opencode",
            "root": ".opencode/skills",
            "target": ".opencode/skills/review-code",
            "installed": false,
            "discoverable": true,
            "action": "create-link",
            "reason": "target missing; link planned"
          }
        ]
      }
    ],
    "required": [],
    "plan": {
      "operations": [
        {
          "action": "preserve",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "target": ".opencode/skills/find-blind-spots",
          "source": "<temp>/unmanaged/skills/find-blind-spots",
          "reason": "existing skill directory preserved (unmanaged)"
        },
        {
          "action": "create-link",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "target": ".opencode/skills/implement-from-prompt",
          "source": "<temp>/unmanaged/skills/implement-from-prompt",
          "reason": "target missing; link planned"
        },
        {
          "action": "create-link",
          "host": "opencode",
          "skillId": "review-code",
          "target": ".opencode/skills/review-code",
          "source": "<temp>/unmanaged/skills/review-code",
          "reason": "target missing; link planned"
        }
      ],
      "summary": {
        "createLink": 2,
        "replaceManaged": 0,
        "skip": 0,
        "preserve": 1,
        "conflict": 0
      }
    },
    "shadows": [],
    "diagnostics": [],
    "readiness": {
      "ready": true,
      "blocking": false,
      "requiredSatisfied": true
    },
    "digest": "<sha256>"
  },
  "unmanagedApply.exit": 0,
  "unmanagedApply.signal": null,
  "unmanagedApply.stderr": "",
  "unmanagedApply.stdout": {
    "command": "activation apply",
    "status": "applied",
    "ok": true,
    "project": "<temp>/unmanaged/project",
    "profile": "<temp>/unmanaged/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": "<sha256>",
    "postimageDigest": "<sha256>",
    "operations": [
      {
        "action": "preserve",
        "outcome": "preserved",
        "host": "opencode",
        "skillId": "find-blind-spots",
        "target": ".opencode/skills/find-blind-spots",
        "source": "<temp>/unmanaged/skills/find-blind-spots",
        "reason": "existing skill directory preserved (unmanaged)"
      },
      {
        "action": "create-link",
        "outcome": "created",
        "host": "opencode",
        "skillId": "implement-from-prompt",
        "target": ".opencode/skills/implement-from-prompt",
        "source": "<temp>/unmanaged/skills/implement-from-prompt",
        "reason": "target missing; link planned"
      },
      {
        "action": "create-link",
        "outcome": "created",
        "host": "opencode",
        "skillId": "review-code",
        "target": ".opencode/skills/review-code",
        "source": "<temp>/unmanaged/skills/review-code",
        "reason": "target missing; link planned"
      }
    ],
    "summary": {
      "created": 2,
      "replaced": 0,
      "skipped": 0,
      "preserved": 1
    },
    "diagnostics": [],
    "message": "applied 2 project-local managed link(s)"
  },
  "unmanagedApply.filesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".opencode/skills/find-blind-spots",
      "dir"
    ],
    [
      ".opencode/skills/find-blind-spots/custom.txt",
      "file",
      "unmanaged custom content\n"
    ],
    [
      ".opencode/skills/find-blind-spots/SKILL.md",
      "file",
      "---\nname: find-blind-spots\ndescription: Parity fixture skill find-blind-spots.\n---\n\n# find-blind-spots\n"
    ],
    [
      ".opencode/skills/implement-from-prompt",
      "symlink",
      "<temp>/unmanaged/skills/implement-from-prompt"
    ],
    [
      ".opencode/skills/review-code",
      "symlink",
      "<temp>/unmanaged/skills/review-code"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "unmanagedRollback.exit": 0,
  "unmanagedRollback.signal": null,
  "unmanagedRollback.stderr": "",
  "unmanagedRollback.stdout": {
    "command": "activation rollback",
    "status": "rolled_back",
    "ok": true,
    "project": "<temp>/unmanaged/project",
    "planDigest": "<sha256>",
    "computedPlanDigest": null,
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": "<sha256>",
    "postimageDigest": "<sha256>",
    "rollbackPostimageDigest": "<sha256>",
    "operations": [
      {
        "target": ".opencode/skills/implement-from-prompt",
        "host": "opencode",
        "skillId": "implement-from-prompt",
        "action": "create-link",
        "source": "<temp>/unmanaged/skills/implement-from-prompt",
        "outcome": "removed"
      },
      {
        "target": ".opencode/skills/review-code",
        "host": "opencode",
        "skillId": "review-code",
        "action": "create-link",
        "source": "<temp>/unmanaged/skills/review-code",
        "outcome": "removed"
      }
    ],
    "summary": {
      "created": 2,
      "replaced": 0,
      "skipped": 0,
      "preserved": 1
    },
    "diagnostics": [],
    "message": "rolled back 2 applied managed target(s)"
  },
  "unmanagedRollback.filesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".opencode/skills/find-blind-spots",
      "dir"
    ],
    [
      ".opencode/skills/find-blind-spots/custom.txt",
      "file",
      "unmanaged custom content\n"
    ],
    [
      ".opencode/skills/find-blind-spots/SKILL.md",
      "file",
      "---\nname: find-blind-spots\ndescription: Parity fixture skill find-blind-spots.\n---\n\n# find-blind-spots\n"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "unmanagedConflictPlan.exit": 1,
  "unmanagedConflictPlan.signal": null,
  "unmanagedConflictPlan.stderr": "",
  "unmanagedConflictPlan.stdout": {
    "version": 1,
    "profile": {
      "name": "parity",
      "composed": [
        "core",
        "parity"
      ]
    },
    "hosts": [
      {
        "host": "opencode",
        "label": "OpenCode",
        "supported": true,
        "root": ".opencode/skills",
        "priority": 1
      }
    ],
    "skills": [
      {
        "id": "find-blind-spots",
        "installed": false,
        "enabled": true,
        "discoverable": true,
        "ready": true,
        "required": false,
        "enforced": false,
        "visibility": "enabled",
        "requiredGates": [],
        "pin": {
          "expected": null,
          "status": "none"
        },
        "dependencies": [],
        "hosts": [
          {
            "host": "opencode",
            "root": ".opencode/skills",
            "target": ".opencode/skills/find-blind-spots",
            "installed": false,
            "discoverable": true,
            "action": "create-link",
            "reason": "target missing; link planned"
          }
        ]
      },
      {
        "id": "implement-from-prompt",
        "installed": false,
        "enabled": true,
        "discoverable": false,
        "ready": false,
        "required": false,
        "enforced": false,
        "visibility": "enabled",
        "requiredGates": [],
        "pin": {
          "expected": null,
          "status": "none"
        },
        "dependencies": [],
        "hosts": [
          {
            "host": "opencode",
            "root": ".opencode/skills",
            "target": ".opencode/skills/implement-from-prompt",
            "installed": false,
            "discoverable": false,
            "action": "conflict",
            "reason": "unmanaged symlink preserved (points to other-skill)"
          }
        ]
      },
      {
        "id": "review-code",
        "installed": false,
        "enabled": true,
        "discoverable": true,
        "ready": true,
        "required": false,
        "enforced": false,
        "visibility": "enabled",
        "requiredGates": [],
        "pin": {
          "expected": null,
          "status": "none"
        },
        "dependencies": [],
        "hosts": [
          {
            "host": "opencode",
            "root": ".opencode/skills",
            "target": ".opencode/skills/review-code",
            "installed": false,
            "discoverable": true,
            "action": "create-link",
            "reason": "target missing; link planned"
          }
        ]
      }
    ],
    "required": [],
    "plan": {
      "operations": [
        {
          "action": "create-link",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "target": ".opencode/skills/find-blind-spots",
          "source": "<temp>/conflict/skills/find-blind-spots",
          "reason": "target missing; link planned"
        },
        {
          "action": "conflict",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "target": ".opencode/skills/implement-from-prompt",
          "source": "<temp>/conflict/skills/implement-from-prompt",
          "reason": "unmanaged symlink preserved (points to other-skill)"
        },
        {
          "action": "create-link",
          "host": "opencode",
          "skillId": "review-code",
          "target": ".opencode/skills/review-code",
          "source": "<temp>/conflict/skills/review-code",
          "reason": "target missing; link planned"
        }
      ],
      "summary": {
        "createLink": 2,
        "replaceManaged": 0,
        "skip": 0,
        "preserve": 0,
        "conflict": 1
      }
    },
    "shadows": [
      {
        "kind": "shadow",
        "skillId": "implement-from-prompt",
        "host": "opencode",
        "path": ".opencode/skills/implement-from-prompt",
        "precedenceHost": null,
        "shadowedBy": null,
        "reason": "unmanaged symlink preserved (points to other-skill)"
      }
    ],
    "diagnostics": [
      {
        "code": "target-conflict",
        "severity": "error",
        "message": ".opencode/skills/implement-from-prompt holds an unmanaged symlink; preserved",
        "subject": "implement-from-prompt"
      }
    ],
    "readiness": {
      "ready": false,
      "blocking": true,
      "requiredSatisfied": true
    },
    "digest": "<sha256>"
  },
  "unmanagedConflictApply.exit": 1,
  "unmanagedConflictApply.signal": null,
  "unmanagedConflictApply.stderr": "",
  "unmanagedConflictApply.stdout": {
    "command": "activation apply",
    "status": "refused",
    "ok": false,
    "project": "<temp>/conflict/project",
    "profile": "<temp>/conflict/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": null,
    "receiptDigest": null,
    "journalDigest": null,
    "postimageDigest": null,
    "operations": [],
    "summary": {
      "created": 0,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "plan-blocking",
        "severity": "error",
        "message": "resolution has blocking findings; refusing to apply",
        "subject": null
      },
      {
        "code": "plan-conflict",
        "severity": "error",
        "message": "resolution contains conflict operations; refusing to apply without overwriting unmanaged targets",
        "subject": null
      },
      {
        "code": "target-conflict",
        "severity": "error",
        "message": ".opencode/skills/implement-from-prompt holds an unmanaged symlink; preserved",
        "subject": "implement-from-prompt"
      }
    ],
    "message": "refused: approval or plan validation failed; no files were changed"
  },
  "corruptReceipt.exit": 2,
  "corruptReceipt.stderr": "activation-rollback: cannot parse activation receipt <temp>/corrupt/project/.peritia/activation/receipt.json: Expected property name or '}' in JSON at position 2 (line 1 column 3)\n",
  "futureReceipt.exit": 2,
  "futureReceipt.stderr": "activation-apply: malformed activation receipt <temp>/future/project/.peritia/activation/receipt.json: receipt-malformed: receipt approval must carry planDigest and yes: true; receipt-malformed: receipt backupDigest must be a non-empty string; receipt-malformed: receipt backupPath must be a non-empty string; receipt-malformed: receipt createdAt must be a non-empty string; receipt-malformed: receipt operations must be an array; receipt-malformed: receipt planDigest must be a non-empty string; receipt-malformed: receipt postimage must be an object; receipt-malformed: receipt postimageDigest must be a non-empty string; receipt-malformed: receipt status must be applied, rolled_back or failed; receipt-malformed: receipt summary must be an object; receipt-version-incompatible: receipt version must be 1.0.0; unsupported future/incompatible version\n",
  "staleReceiptRollback.exit": 1,
  "staleReceiptRollback.signal": null,
  "staleReceiptRollback.stderr": "",
  "staleReceiptRollback.stdout": {
    "command": "activation rollback",
    "status": "refused",
    "ok": false,
    "project": "<temp>/stale/project",
    "planDigest": "<sha256>",
    "computedPlanDigest": null,
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": null,
    "postimageDigest": "<sha256>",
    "rollbackPostimageDigest": null,
    "operations": [],
    "summary": {
      "created": 3,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "backup-mismatch",
        "severity": "error",
        "message": "backup digest does not match the receipt backupDigest",
        "subject": null
      }
    ],
    "message": "refused: rollback preimage/drift check failed; no files were changed"
  },
  "driftRollback.exit": 1,
  "driftRollback.signal": null,
  "driftRollback.stderr": "",
  "driftRollback.stdout": {
    "command": "activation rollback",
    "status": "refused",
    "ok": false,
    "project": "<temp>/drift/project",
    "planDigest": "<sha256>",
    "computedPlanDigest": null,
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": null,
    "postimageDigest": "<sha256>",
    "rollbackPostimageDigest": null,
    "operations": [],
    "summary": {
      "created": 3,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "rollback-drift",
        "severity": "error",
        "message": "postimage drift at .opencode/skills/find-blind-spots; refusing rollback with no removals",
        "subject": ".opencode/skills/find-blind-spots"
      }
    ],
    "message": "refused: rollback preimage/drift check failed; no files were changed"
  },
  "unsafeStateRollback.exit": 1,
  "unsafeStateRollback.signal": null,
  "unsafeStateRollback.stderr": "",
  "unsafeStateRollback.stdout": {
    "command": "activation rollback",
    "status": "refused",
    "ok": false,
    "project": "<temp>/unsafe/project",
    "planDigest": null,
    "computedPlanDigest": null,
    "approval": null,
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": null,
    "receiptDigest": null,
    "journalDigest": null,
    "postimageDigest": null,
    "rollbackPostimageDigest": null,
    "operations": [],
    "summary": null,
    "diagnostics": [
      {
        "code": "state-path-unsafe",
        "severity": "error",
        "message": "<temp>/unsafe/project/.peritia/activation is a symlink; refusing to follow it",
        "subject": null
      }
    ],
    "message": "refused unsafe activation state path"
  },
  "enospc.result": {
    "command": "activation apply",
    "status": "failed",
    "ok": false,
    "project": "<temp>/enospc/project",
    "profile": "<temp>/enospc/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": null,
    "postimageDigest": "<sha256>",
    "operations": [],
    "summary": {
      "created": 0,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "apply-failed",
        "severity": "error",
        "message": "apply failed before any target mutation; verified restoration: all 3 touched target(s) match the expected preimage: injected ENOSPC while writing journal",
        "subject": null
      }
    ],
    "recovery": {
      "outcome": "verified",
      "verified": true,
      "expectedState": "preimage",
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        },
        {
          "target": ".opencode/skills/review-code",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        }
      ],
      "affectedTargets": [],
      "errors": [
        "injected ENOSPC while writing journal"
      ],
      "nextSteps": [
        "Inspect the original error, then re-run peritia activation plan or the failed activation command when ready."
      ],
      "message": "verified restoration: all 3 touched target(s) match the expected preimage"
    },
    "message": "apply failed before any target mutation; verified restoration: all 3 touched target(s) match the expected preimage: injected ENOSPC while writing journal"
  },
  "enospc.artifacts": {
    "receipt": {
      "kind": "activation-receipt",
      "version": "1.0.0",
      "status": "failed",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "operations": [],
      "summary": {
        "created": 0,
        "replaced": 0,
        "skipped": 0,
        "preserved": 0
      },
      "postimage": {
        "targets": {}
      },
      "postimageDigest": "<sha256>",
      "rollback": null,
      "error": "injected ENOSPC while writing journal",
      "recovery": {
        "outcome": "verified",
        "verified": true,
        "expectedState": "preimage",
        "targets": [
          {
            "target": ".opencode/skills/find-blind-spots",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          },
          {
            "target": ".opencode/skills/implement-from-prompt",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          },
          {
            "target": ".opencode/skills/review-code",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          }
        ],
        "affectedTargets": [],
        "errors": [
          "injected ENOSPC while writing journal"
        ],
        "nextSteps": [
          "Inspect the original error, then re-run peritia activation plan or the failed activation command when ready."
        ],
        "message": "verified restoration: all 3 touched target(s) match the expected preimage"
      },
      "digest": "<sha256>"
    }
  },
  "enospc.filesystem": [
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "eacces.result": {
    "command": "activation apply",
    "status": "failed",
    "ok": false,
    "project": "<temp>/eacces/project",
    "profile": "<temp>/eacces/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": "<sha256>",
    "postimageDigest": "<sha256>",
    "operations": [],
    "summary": {
      "created": 0,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "apply-failed",
        "severity": "error",
        "message": "apply failed before any target mutation; verified restoration: all 3 touched target(s) match the expected preimage: injected EACCES while writing backup",
        "subject": null
      }
    ],
    "recovery": {
      "outcome": "verified",
      "verified": true,
      "expectedState": "preimage",
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        },
        {
          "target": ".opencode/skills/review-code",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        }
      ],
      "affectedTargets": [],
      "errors": [
        "injected EACCES while writing backup"
      ],
      "nextSteps": [
        "Inspect the original error, then re-run peritia activation plan or the failed activation command when ready."
      ],
      "message": "verified restoration: all 3 touched target(s) match the expected preimage"
    },
    "message": "apply failed before any target mutation; verified restoration: all 3 touched target(s) match the expected preimage: injected EACCES while writing backup"
  },
  "eacces.artifacts": {
    "receipt": {
      "kind": "activation-receipt",
      "version": "1.0.0",
      "status": "failed",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "operations": [],
      "summary": {
        "created": 0,
        "replaced": 0,
        "skipped": 0,
        "preserved": 0
      },
      "postimage": {
        "targets": {}
      },
      "postimageDigest": "<sha256>",
      "rollback": null,
      "error": "injected EACCES while writing backup",
      "recovery": {
        "outcome": "verified",
        "verified": true,
        "expectedState": "preimage",
        "targets": [
          {
            "target": ".opencode/skills/find-blind-spots",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          },
          {
            "target": ".opencode/skills/implement-from-prompt",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          },
          {
            "target": ".opencode/skills/review-code",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          }
        ],
        "affectedTargets": [],
        "errors": [
          "injected EACCES while writing backup"
        ],
        "nextSteps": [
          "Inspect the original error, then re-run peritia activation plan or the failed activation command when ready."
        ],
        "message": "verified restoration: all 3 touched target(s) match the expected preimage"
      },
      "digest": "<sha256>"
    },
    "journal": {
      "kind": "activation-journal",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "phase": "failed",
      "operations": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/eacces/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/eacces/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/eacces/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/eacces/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/eacces/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/eacces/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      ],
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/eacces/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/eacces/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/eacces/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "previous": {
        "receipt": null,
        "backup": null
      },
      "digest": "<sha256>"
    }
  },
  "eacces.filesystem": [
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "mid.result": {
    "command": "activation apply",
    "status": "failed",
    "ok": false,
    "project": "<temp>/mid/project",
    "profile": "<temp>/mid/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": "<sha256>",
    "postimageDigest": "<sha256>",
    "operations": [],
    "summary": {
      "created": 0,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "apply-failed",
        "severity": "error",
        "message": "apply failed; verified restoration: all 3 touched target(s) match the expected preimage: injected interruption after operation 1",
        "subject": null
      }
    ],
    "recovery": {
      "outcome": "verified",
      "verified": true,
      "expectedState": "preimage",
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        },
        {
          "target": ".opencode/skills/review-code",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        }
      ],
      "affectedTargets": [],
      "errors": [
        "injected interruption after operation 1"
      ],
      "nextSteps": [
        "Inspect the original error, then re-run peritia activation plan or the failed activation command when ready."
      ],
      "message": "verified restoration: all 3 touched target(s) match the expected preimage"
    },
    "message": "apply failed; verified restoration: all 3 touched target(s) match the expected preimage: injected interruption after operation 1"
  },
  "mid.artifacts": {
    "backup": {
      "kind": "activation-backup",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/mid/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/mid/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/mid/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        }
      ],
      "digest": "<sha256>"
    },
    "receipt": {
      "kind": "activation-receipt",
      "version": "1.0.0",
      "status": "failed",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "operations": [],
      "summary": {
        "created": 0,
        "replaced": 0,
        "skipped": 0,
        "preserved": 0
      },
      "postimage": {
        "targets": {}
      },
      "postimageDigest": "<sha256>",
      "rollback": null,
      "error": "injected interruption after operation 1",
      "recovery": {
        "outcome": "verified",
        "verified": true,
        "expectedState": "preimage",
        "targets": [
          {
            "target": ".opencode/skills/find-blind-spots",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          },
          {
            "target": ".opencode/skills/implement-from-prompt",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          },
          {
            "target": ".opencode/skills/review-code",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          }
        ],
        "affectedTargets": [],
        "errors": [
          "injected interruption after operation 1"
        ],
        "nextSteps": [
          "Inspect the original error, then re-run peritia activation plan or the failed activation command when ready."
        ],
        "message": "verified restoration: all 3 touched target(s) match the expected preimage"
      },
      "digest": "<sha256>"
    },
    "journal": {
      "kind": "activation-journal",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "phase": "failed",
      "operations": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/mid/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/mid/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/mid/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/mid/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/mid/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/mid/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      ],
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/mid/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/mid/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/mid/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "previous": {
        "receipt": null,
        "backup": null
      },
      "digest": "<sha256>"
    }
  },
  "mid.filesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "compensation.result": {
    "command": "activation apply",
    "status": "failed",
    "ok": false,
    "project": "<temp>/compensation/project",
    "profile": "<temp>/compensation/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": "<sha256>",
    "postimageDigest": "<sha256>",
    "operations": [],
    "summary": {
      "created": 0,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "apply-failed",
        "severity": "error",
        "message": "apply failed; recovery-required: 1 of 3 touched target(s) differ from the expected preimage: injected mid-apply failure",
        "subject": null
      },
      {
        "code": "compensation-failed",
        "severity": "error",
        "message": ".opencode/skills/find-blind-spots: injected compensation failure",
        "subject": ".opencode/skills/find-blind-spots"
      }
    ],
    "recovery": {
      "outcome": "recovery-required",
      "verified": false,
      "expectedState": "preimage",
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "verified": false,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "symlink",
            "target": "<temp>/compensation/skills/find-blind-spots"
          },
          "error": "injected compensation failure"
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        },
        {
          "target": ".opencode/skills/review-code",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null
        }
      ],
      "affectedTargets": [
        ".opencode/skills/find-blind-spots"
      ],
      "errors": [
        "injected mid-apply failure",
        "injected compensation failure"
      ],
      "nextSteps": [
        "Inspect each affected target with ls -la and readlink before any further activation command.",
        "Restore each affected target to the preimage recorded in .peritia/activation/backup.json (or absent for a created link) manually; nothing is repaired automatically.",
        "Re-run peritia activation plan and peritia activation apply only after every affected target matches its expected preimage."
      ],
      "message": "recovery-required: 1 of 3 touched target(s) differ from the expected preimage"
    },
    "message": "apply failed; recovery-required: 1 of 3 touched target(s) differ from the expected preimage: injected mid-apply failure"
  },
  "compensation.artifacts": {
    "backup": {
      "kind": "activation-backup",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/compensation/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/compensation/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/compensation/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        }
      ],
      "digest": "<sha256>"
    },
    "receipt": {
      "kind": "activation-receipt",
      "version": "1.0.0",
      "status": "failed",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "operations": [],
      "summary": {
        "created": 0,
        "replaced": 0,
        "skipped": 0,
        "preserved": 0
      },
      "postimage": {
        "targets": {}
      },
      "postimageDigest": "<sha256>",
      "rollback": null,
      "error": "injected mid-apply failure",
      "recovery": {
        "outcome": "recovery-required",
        "verified": false,
        "expectedState": "preimage",
        "targets": [
          {
            "target": ".opencode/skills/find-blind-spots",
            "verified": false,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "symlink",
              "target": "<temp>/compensation/skills/find-blind-spots"
            },
            "error": "injected compensation failure"
          },
          {
            "target": ".opencode/skills/implement-from-prompt",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          },
          {
            "target": ".opencode/skills/review-code",
            "verified": true,
            "expected": {
              "kind": "absent"
            },
            "observed": {
              "kind": "absent"
            },
            "error": null
          }
        ],
        "affectedTargets": [
          ".opencode/skills/find-blind-spots"
        ],
        "errors": [
          "injected mid-apply failure",
          "injected compensation failure"
        ],
        "nextSteps": [
          "Inspect each affected target with ls -la and readlink before any further activation command.",
          "Restore each affected target to the preimage recorded in .peritia/activation/backup.json (or absent for a created link) manually; nothing is repaired automatically.",
          "Re-run peritia activation plan and peritia activation apply only after every affected target matches its expected preimage."
        ],
        "message": "recovery-required: 1 of 3 touched target(s) differ from the expected preimage"
      },
      "digest": "<sha256>"
    },
    "journal": {
      "kind": "activation-journal",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "phase": "failed",
      "operations": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/compensation/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/compensation/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/compensation/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/compensation/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/compensation/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/compensation/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      ],
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/compensation/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/compensation/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/compensation/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "previous": {
        "receipt": null,
        "backup": null
      },
      "digest": "<sha256>"
    }
  },
  "compensation.filesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".opencode/skills/find-blind-spots",
      "symlink",
      "<temp>/compensation/skills/find-blind-spots"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "partialRollback.result": {
    "command": "activation rollback",
    "status": "failed",
    "ok": false,
    "project": "<temp>/partial/project",
    "planDigest": "<sha256>",
    "computedPlanDigest": null,
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": "<sha256>",
    "postimageDigest": "<sha256>",
    "rollbackPostimageDigest": null,
    "operations": [],
    "summary": {
      "created": 3,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "compensation-failed",
        "severity": "error",
        "message": ".opencode/skills/find-blind-spots: injected rollback compensation failure",
        "subject": ".opencode/skills/find-blind-spots"
      },
      {
        "code": "rollback-failed",
        "severity": "error",
        "message": "rollback failed; recovery-required: 1 of 3 touched target(s) differ from the applied postimage: injected partial rollback failure",
        "subject": null
      }
    ],
    "recovery": {
      "outcome": "recovery-required",
      "verified": false,
      "expectedState": "applied-postimage",
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "verified": false,
          "expected": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/find-blind-spots"
          },
          "observed": {
            "kind": "absent"
          },
          "error": "injected rollback compensation failure"
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "verified": true,
          "expected": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/implement-from-prompt"
          },
          "observed": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/implement-from-prompt"
          },
          "error": null
        },
        {
          "target": ".opencode/skills/review-code",
          "verified": true,
          "expected": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/review-code"
          },
          "observed": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/review-code"
          },
          "error": null
        }
      ],
      "affectedTargets": [
        ".opencode/skills/find-blind-spots"
      ],
      "errors": [
        "injected partial rollback failure",
        "injected rollback compensation failure"
      ],
      "nextSteps": [
        "Inspect each affected target with ls -la and readlink before any further activation command.",
        "Restore each affected target to the applied symlink recorded in .peritia/activation/backup.json and .peritia/activation/receipt.json manually; nothing is repaired automatically.",
        "Re-run peritia activation rollback only after every affected target matches the applied postimage."
      ],
      "message": "recovery-required: 1 of 3 touched target(s) differ from the applied postimage"
    },
    "message": "rollback failed; recovery-required: 1 of 3 touched target(s) differ from the applied postimage: injected partial rollback failure"
  },
  "partialRollback.artifacts": {
    "backup": {
      "kind": "activation-backup",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/partial/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/partial/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/partial/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        }
      ],
      "digest": "<sha256>"
    },
    "receipt": {
      "kind": "activation-receipt",
      "version": "1.0.0",
      "status": "applied",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "operations": [
        {
          "action": "create-link",
          "outcome": "created",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "target": ".opencode/skills/find-blind-spots",
          "source": "<temp>/partial/skills/find-blind-spots",
          "reason": "target missing; link planned"
        },
        {
          "action": "create-link",
          "outcome": "created",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "target": ".opencode/skills/implement-from-prompt",
          "source": "<temp>/partial/skills/implement-from-prompt",
          "reason": "target missing; link planned"
        },
        {
          "action": "create-link",
          "outcome": "created",
          "host": "opencode",
          "skillId": "review-code",
          "target": ".opencode/skills/review-code",
          "source": "<temp>/partial/skills/review-code",
          "reason": "target missing; link planned"
        }
      ],
      "summary": {
        "created": 3,
        "replaced": 0,
        "skipped": 0,
        "preserved": 0
      },
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "rollback": null,
      "error": null,
      "digest": "<sha256>"
    },
    "journal": {
      "kind": "activation-journal",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:01.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "phase": "failed",
      "operations": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/partial/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/partial/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/partial/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      ],
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/partial/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "previous": {
        "receipt": null,
        "backup": null
      },
      "digest": "<sha256>"
    }
  },
  "partialRollback.filesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".opencode/skills/implement-from-prompt",
      "symlink",
      "<temp>/partial/skills/implement-from-prompt"
    ],
    [
      ".opencode/skills/review-code",
      "symlink",
      "<temp>/partial/skills/review-code"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "parentSwap.result": {
    "command": "activation apply",
    "status": "failed",
    "ok": false,
    "project": "<temp>/project",
    "profile": "<temp>/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": "<sha256>",
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": "<sha256>",
    "journalDigest": "<sha256>",
    "postimageDigest": "<sha256>",
    "operations": [],
    "summary": {
      "created": 0,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "apply-failed",
        "severity": "error",
        "message": "apply failed before any target mutation; recovery-required: 3 of 3 touched target(s) differ from the expected preimage: path/target revalidation failed (symlink-ancestor-escape) for .opencode/skills/find-blind-spots during create-link: parent <temp>/project/.opencode was swapped from directory to a symlink; refusing to follow it; expected {\"kind\":\"absent\"}; observed {\"kind\":\"absent\"}; affected targets: .opencode/skills/find-blind-spots; recovery-required: inspect and restore manually before retrying",
        "subject": null
      },
      {
        "code": "revalidation-failed",
        "severity": "error",
        "message": "revalidation failed (symlink-ancestor-escape) for .opencode/skills/find-blind-spots: expected={\"kind\":\"absent\"} observed={\"kind\":\"absent\"} affected-targets=.opencode/skills/find-blind-spots; recovery-required: Inspect the project root and every parent directory with ls -ld/readlink without following symlinks before any further activation command. Restore the expected real project-local parent chain manually or remove only your own unexpected entry; nothing is overwritten or deleted recursively and nothing is repaired automatically. Run peritia doctor --project <project> and peritia activation plan, then retry only after parent directories are real directories contained inside the exact project root. Inspect the target and its parent chain read-only with ls -ld, ls -la and readlink before any further activation command; expected vs observed state is reported above. Nothing is overwritten, removed recursively or repaired automatically; restore expected state or remove only your own entry manually, then run peritia doctor --project <project>.",
        "subject": ".opencode/skills/find-blind-spots"
      }
    ],
    "recovery": {
      "outcome": "recovery-required",
      "verified": false,
      "expectedState": "preimage",
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "verified": false,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "unreadable",
            "error": "<temp>/project/.opencode is a symlink; refusing to follow it"
          },
          "error": "<temp>/project/.opencode is a symlink; refusing to follow it"
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "verified": false,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "unreadable",
            "error": "<temp>/project/.opencode is a symlink; refusing to follow it"
          },
          "error": "<temp>/project/.opencode is a symlink; refusing to follow it"
        },
        {
          "target": ".opencode/skills/review-code",
          "verified": false,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "unreadable",
            "error": "<temp>/project/.opencode is a symlink; refusing to follow it"
          },
          "error": "<temp>/project/.opencode is a symlink; refusing to follow it"
        }
      ],
      "affectedTargets": [
        ".opencode/skills/find-blind-spots",
        ".opencode/skills/implement-from-prompt",
        ".opencode/skills/review-code"
      ],
      "errors": [
        "path/target revalidation failed (symlink-ancestor-escape) for .opencode/skills/find-blind-spots during create-link: parent <temp>/project/.opencode was swapped from directory to a symlink; refusing to follow it; expected {\"kind\":\"absent\"}; observed {\"kind\":\"absent\"}; affected targets: .opencode/skills/find-blind-spots; recovery-required: inspect and restore manually before retrying",
        "<temp>/project/.opencode is a symlink; refusing to follow it"
      ],
      "nextSteps": [
        "Inspect each affected target with ls -la and readlink before any further activation command.",
        "Restore each affected target to the preimage recorded in .peritia/activation/backup.json (or absent for a created link) manually; nothing is repaired automatically.",
        "Re-run peritia activation plan and peritia activation apply only after every affected target matches its expected preimage."
      ],
      "message": "recovery-required: 3 of 3 touched target(s) differ from the expected preimage"
    },
    "message": "apply failed before any target mutation; recovery-required: 3 of 3 touched target(s) differ from the expected preimage: path/target revalidation failed (symlink-ancestor-escape) for .opencode/skills/find-blind-spots during create-link: parent <temp>/project/.opencode was swapped from directory to a symlink; refusing to follow it; expected {\"kind\":\"absent\"}; observed {\"kind\":\"absent\"}; affected targets: .opencode/skills/find-blind-spots; recovery-required: inspect and restore manually before retrying"
  },
  "parentSwap.filesystem": [
    [
      ".opencode",
      "symlink",
      "<temp>/outside"
    ],
    [
      ".opencode-moved",
      "dir"
    ],
    [
      ".opencode-moved/skills",
      "dir"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "kill.filesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".opencode/skills/find-blind-spots",
      "symlink",
      "<temp>/skills/find-blind-spots"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/lock",
      "dir"
    ],
    [
      ".peritia/activation/lock/owner.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "kill.doctor.activation": {
    "status": "incomplete-journal",
    "active": true,
    "summary": "status=incomplete-journal journal-phase=mutating journal-incomplete=yes targets=3 affected=1 active=yes",
    "journal": {
      "exists": true,
      "phase": "mutating",
      "incomplete": true,
      "recoveryRequired": true,
      "planDigest": "<sha256>",
      "digest": "<sha256>",
      "error": "journal phase mutating; transaction was interrupted before an applied receipt"
    },
    "receipt": {
      "exists": false,
      "status": null,
      "planDigest": null,
      "digest": null,
      "verifiedRecovery": false,
      "recoveryOutcome": null,
      "error": null
    },
    "backup": {
      "exists": true,
      "planDigest": "<sha256>",
      "digest": "<sha256>",
      "error": null
    },
    "targets": [
      {
        "target": ".opencode/skills/find-blind-spots",
        "observed": {
          "kind": "symlink",
          "target": "<temp>/skills/find-blind-spots"
        },
        "expectedPreimage": {
          "kind": "absent"
        },
        "expectedPostimage": {
          "kind": "symlink",
          "target": "<temp>/skills/find-blind-spots"
        },
        "state": "applied-postimage",
        "verified": true,
        "error": null
      },
      {
        "target": ".opencode/skills/implement-from-prompt",
        "observed": {
          "kind": "absent"
        },
        "expectedPreimage": {
          "kind": "absent"
        },
        "expectedPostimage": {
          "kind": "symlink",
          "target": "<temp>/skills/implement-from-prompt"
        },
        "state": "preimage",
        "verified": true,
        "error": null
      },
      {
        "target": ".opencode/skills/review-code",
        "observed": {
          "kind": "absent"
        },
        "expectedPreimage": {
          "kind": "absent"
        },
        "expectedPostimage": {
          "kind": "symlink",
          "target": "<temp>/skills/review-code"
        },
        "state": "preimage",
        "verified": true,
        "error": null
      }
    ],
    "affectedTargets": [
      ".opencode/skills/find-blind-spots"
    ],
    "errors": [],
    "nextSteps": [
      "Inspect each target with ls -la and readlink; 1 target(s) still match the applied postimage and can be restored to the recorded preimage.",
      "Run peritia activation rollback --project <project> to restore only matching targets to the preimage; unexpected/unreadable targets are never overwritten.",
      "Re-run peritia doctor --project <project> after rollback to confirm the activation state."
    ],
    "readOnly": true
  },
  "kill.rollback.exit": 0,
  "kill.rollback.signal": null,
  "kill.rollback.stderr": "",
  "kill.rollback.stdout": {
    "command": "activation rollback",
    "status": "rolled_back",
    "ok": true,
    "project": "<temp>/project",
    "planDigest": null,
    "computedPlanDigest": null,
    "approval": null,
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": null,
    "receiptDigest": null,
    "journalDigest": "<sha256>",
    "postimageDigest": null,
    "rollbackPostimageDigest": null,
    "operations": [
      {
        "target": ".opencode/skills/find-blind-spots",
        "host": "opencode",
        "skillId": "find-blind-spots",
        "action": "create-link",
        "source": "<temp>/skills/find-blind-spots",
        "outcome": "removed"
      },
      {
        "target": ".opencode/skills/implement-from-prompt",
        "host": "opencode",
        "skillId": "implement-from-prompt",
        "action": "create-link",
        "source": "<temp>/skills/implement-from-prompt",
        "outcome": "removed"
      },
      {
        "target": ".opencode/skills/review-code",
        "host": "opencode",
        "skillId": "review-code",
        "action": "create-link",
        "source": "<temp>/skills/review-code",
        "outcome": "removed"
      }
    ],
    "summary": null,
    "diagnostics": [],
    "recovery": {
      "outcome": "verified",
      "verified": true,
      "expectedState": "preimage",
      "decision": "noop",
      "safeToRestore": true,
      "preimageTargets": [
        ".opencode/skills/find-blind-spots",
        ".opencode/skills/implement-from-prompt",
        ".opencode/skills/review-code"
      ],
      "postimageTargets": [],
      "unexpectedTargets": [],
      "unreadableTargets": [],
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null,
          "action": "create-link",
          "source": "<temp>/skills/find-blind-spots",
          "expectedPostimage": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots"
          },
          "state": "preimage"
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null,
          "action": "create-link",
          "source": "<temp>/skills/implement-from-prompt",
          "expectedPostimage": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt"
          },
          "state": "preimage"
        },
        {
          "target": ".opencode/skills/review-code",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null,
          "action": "create-link",
          "source": "<temp>/skills/review-code",
          "expectedPostimage": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code"
          },
          "state": "preimage"
        }
      ],
      "affectedTargets": [],
      "errors": [],
      "nextSteps": [
        "All transaction targets match the recorded preimage; no files need to change.",
        "Inspect .peritia/activation/journal.json and .peritia/activation/receipt.json before the next activation command."
      ],
      "message": "verified restoration: all 3 transaction target(s) match the recorded preimage"
    },
    "message": "recovered interrupted activation transaction; verified restoration: all 3 transaction target(s) match the recorded preimage"
  },
  "kill.recovered.filesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "kill.recovered.artifacts": {
    "backup": {
      "kind": "activation-backup",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "managed": true
        }
      ],
      "digest": "<sha256>"
    },
    "journal": {
      "kind": "activation-journal",
      "version": "1.0.0",
      "createdAt": "2026-12-18T00:00:00.000Z",
      "planDigest": "<sha256>",
      "approval": {
        "planDigest": "<sha256>",
        "yes": true
      },
      "backupPath": ".peritia/activation/backup.json",
      "backupDigest": "<sha256>",
      "phase": "rolled-back",
      "operations": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "host": "opencode",
          "skillId": "find-blind-spots",
          "action": "create-link",
          "source": "<temp>/skills/find-blind-spots",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "host": "opencode",
          "skillId": "implement-from-prompt",
          "action": "create-link",
          "source": "<temp>/skills/implement-from-prompt",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          }
        },
        {
          "target": ".opencode/skills/review-code",
          "host": "opencode",
          "skillId": "review-code",
          "action": "create-link",
          "source": "<temp>/skills/review-code",
          "preimage": {
            "kind": "missing"
          },
          "postimage": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      ],
      "postimage": {
        "targets": {
          ".opencode/skills/find-blind-spots": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots",
            "skillId": "find-blind-spots",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/implement-from-prompt": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt",
            "skillId": "implement-from-prompt",
            "managed": true,
            "dangling": false
          },
          ".opencode/skills/review-code": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code",
            "skillId": "review-code",
            "managed": true,
            "dangling": false
          }
        }
      },
      "postimageDigest": "<sha256>",
      "previous": {
        "receipt": null,
        "backup": null
      },
      "digest": "<sha256>"
    }
  },
  "kill.repeatRollback.exit": 0,
  "kill.repeatRollback.signal": null,
  "kill.repeatRollback.stderr": "",
  "kill.repeatRollback.stdout": {
    "command": "activation rollback",
    "status": "noop",
    "ok": true,
    "project": "<temp>/project",
    "planDigest": null,
    "computedPlanDigest": null,
    "approval": null,
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": "<sha256>",
    "receiptDigest": null,
    "journalDigest": "<sha256>",
    "postimageDigest": null,
    "rollbackPostimageDigest": null,
    "operations": [],
    "summary": null,
    "diagnostics": [],
    "recovery": {
      "outcome": "verified",
      "verified": true,
      "expectedState": "preimage",
      "decision": "noop",
      "safeToRestore": true,
      "preimageTargets": [
        ".opencode/skills/find-blind-spots",
        ".opencode/skills/implement-from-prompt",
        ".opencode/skills/review-code"
      ],
      "postimageTargets": [],
      "unexpectedTargets": [],
      "unreadableTargets": [],
      "targets": [
        {
          "target": ".opencode/skills/find-blind-spots",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null,
          "action": "create-link",
          "source": "<temp>/skills/find-blind-spots",
          "expectedPostimage": {
            "kind": "symlink",
            "target": "<temp>/skills/find-blind-spots"
          },
          "state": "preimage"
        },
        {
          "target": ".opencode/skills/implement-from-prompt",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null,
          "action": "create-link",
          "source": "<temp>/skills/implement-from-prompt",
          "expectedPostimage": {
            "kind": "symlink",
            "target": "<temp>/skills/implement-from-prompt"
          },
          "state": "preimage"
        },
        {
          "target": ".opencode/skills/review-code",
          "verified": true,
          "expected": {
            "kind": "absent"
          },
          "observed": {
            "kind": "absent"
          },
          "error": null,
          "action": "create-link",
          "source": "<temp>/skills/review-code",
          "expectedPostimage": {
            "kind": "symlink",
            "target": "<temp>/skills/review-code"
          },
          "state": "preimage"
        }
      ],
      "affectedTargets": [],
      "errors": [],
      "nextSteps": [
        "All transaction targets match the recorded preimage; no files need to change.",
        "Inspect .peritia/activation/journal.json and .peritia/activation/receipt.json before the next activation command."
      ],
      "message": "verified restoration: all 3 transaction target(s) match the recorded preimage"
    },
    "message": "already recovered interrupted activation transaction; verified restoration: all 3 transaction target(s) match the recorded preimage; no changes"
  },
  "concurrent.heldFilesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/lock",
      "dir"
    ],
    [
      ".peritia/activation/lock/owner.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ],
  "concurrent.applyRefused.exit": 1,
  "concurrent.applyRefused.signal": null,
  "concurrent.applyRefused.stderr": "",
  "concurrent.applyRefused.stdout": {
    "command": "activation apply",
    "status": "refused",
    "ok": false,
    "project": "<temp>/project",
    "profile": "<temp>/project/.peritia/profile.json",
    "planDigest": "<sha256>",
    "computedPlanDigest": null,
    "approval": {
      "planDigest": "<sha256>",
      "yes": true
    },
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": null,
    "receiptDigest": null,
    "journalDigest": null,
    "postimageDigest": null,
    "operations": [],
    "summary": {
      "created": 0,
      "replaced": 0,
      "skipped": 0,
      "preserved": 0
    },
    "diagnostics": [
      {
        "code": "lock-busy",
        "severity": "error",
        "message": "lock is held by live owner pid <pid>; refusing to break a live lock; next steps: Run peritia doctor --project <project> and inspect .peritia/activation/lock read-only with ls -la before retrying. Do not delete a live owner's lock or edit malformed/unknown-version lock state; wait for the owning apply/rollback to exit or investigate manually. Retry peritia activation apply or rollback only after the reported lock condition is resolved; no automatic retry is attempted.",
        "subject": ".peritia/activation/lock"
      }
    ],
    "message": "refused: activation lock: lock is held by live owner pid <pid>; refusing to break a live lock; no files were changed"
  },
  "concurrent.rollbackRefused.exit": 1,
  "concurrent.rollbackRefused.signal": null,
  "concurrent.rollbackRefused.stderr": "",
  "concurrent.rollbackRefused.stdout": {
    "command": "activation rollback",
    "status": "refused",
    "ok": false,
    "project": "<temp>/project",
    "planDigest": null,
    "computedPlanDigest": null,
    "approval": null,
    "backupPath": ".peritia/activation/backup.json",
    "receiptPath": ".peritia/activation/receipt.json",
    "journalPath": ".peritia/activation/journal.json",
    "backupDigest": null,
    "receiptDigest": null,
    "journalDigest": null,
    "postimageDigest": null,
    "rollbackPostimageDigest": null,
    "operations": [],
    "summary": null,
    "diagnostics": [
      {
        "code": "lock-busy",
        "severity": "error",
        "message": "lock is held by live owner pid <pid>; refusing to break a live lock; next steps: Run peritia doctor --project <project> and inspect .peritia/activation/lock read-only with ls -la before retrying. Do not delete a live owner's lock or edit malformed/unknown-version lock state; wait for the owning apply/rollback to exit or investigate manually. Retry peritia activation apply or rollback only after the reported lock condition is resolved; no automatic retry is attempted.",
        "subject": ".peritia/activation/lock"
      }
    ],
    "message": "refused: activation lock: lock is held by live owner pid <pid>; refusing to break a live lock; no files were changed"
  },
  "concurrent.appliedFilesystem": [
    [
      ".opencode",
      "dir"
    ],
    [
      ".opencode/skills",
      "dir"
    ],
    [
      ".opencode/skills/find-blind-spots",
      "symlink",
      "<temp>/skills/find-blind-spots"
    ],
    [
      ".opencode/skills/implement-from-prompt",
      "symlink",
      "<temp>/skills/implement-from-prompt"
    ],
    [
      ".opencode/skills/review-code",
      "symlink",
      "<temp>/skills/review-code"
    ],
    [
      ".peritia",
      "dir"
    ],
    [
      ".peritia/activation",
      "dir"
    ],
    [
      ".peritia/activation/backup.json",
      "state-file"
    ],
    [
      ".peritia/activation/journal.json",
      "state-file"
    ],
    [
      ".peritia/activation/receipt.json",
      "state-file"
    ],
    [
      ".peritia/profile.json",
      "file",
      "{\n  \"version\": 1,\n  \"name\": \"parity\",\n  \"extends\": [\n    \"core\"\n  ],\n  \"hosts\": [\n    \"opencode\"\n  ]\n}\n"
    ],
    [
      "notes.txt",
      "file",
      "parity fixture; must remain untouched\n"
    ]
  ]
}


function jsonClone(value) {
  return JSON.parse(JSON.stringify(value))
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex")
}

function independentCanonical(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null"
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => independentCanonical(item)).join(",")}]`
  }
  const keys = Object.keys(value).sort()
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${independentCanonical(value[key])}`)
    .join(",")}}`
}

function independentDigest(value) {
  return `sha256:${sha256(independentCanonical(value))}`
}

async function withTemp(prefix, fn) {
  const base = mkdtempSync(join(tmpdir(), prefix))
  try {
    return await fn(base)
  } finally {
    rmSync(base, { recursive: true, force: true })
    assert.equal(existsSync(base), false, "temporary parity fixture must be cleaned up")
  }
}

function skillBody(id) {
  return `---\nname: ${id}\ndescription: Parity fixture skill ${id}.\n---\n\n# ${id}\n`
}

function materialize(base) {
  const project = join(base, "project")
  const skills = join(base, "skills")
  const home = join(base, "home")
  const temp = join(base, "tmp")
  mkdirSync(join(project, ".peritia"), { recursive: true })
  writeFileSync(
    join(project, ".peritia", "profile.json"),
    `${JSON.stringify(
      {
        version: 1,
        name: "parity",
        extends: ["core"],
        hosts: ["opencode"],
      },
      null,
      2,
    )}\n`,
  )
  writeFileSync(join(project, "notes.txt"), "parity fixture; must remain untouched\n")
  for (const id of SKILL_IDS) {
    const dir = join(skills, id)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, "SKILL.md"), skillBody(id))
  }
  mkdirSync(join(skills, SKILL_IDS[0], "reference"), { recursive: true })
  writeFileSync(join(skills, SKILL_IDS[0], "reference", "notes.txt"), "alpha reference\n")
  writeFileSync(
    join(base, "skills.index.json"),
    `${JSON.stringify(
      {
        version: 1,
        scopes: {
          pipeline: { skills: [SKILL_IDS[0], SKILL_IDS[1]] },
          verify: { skills: [SKILL_IDS[2]] },
        },
      },
      null,
      2,
    )}\n`,
  )
  mkdirSync(home, { recursive: true })
  mkdirSync(temp, { recursive: true })
  return {
    base,
    project,
    skills,
    home,
    temp,
    index: join(base, "skills.index.json"),
  }
}

function envFor(fx) {
  const env = { ...process.env }
  for (const key of [
    "OPENCODE_CONFIG_CONTENT",
    "OPENCODE_CONFIG",
    "OPENCODE",
    "NODE_OPTIONS",
    "NODE_PATH",
    "AI_AGENT",
    "GITHUB_TOKEN",
    "GH_TOKEN",
  ]) {
    delete env[key]
  }
  env.HOME = fx.home
  env.XDG_CONFIG_HOME = join(fx.home, ".config")
  env.XDG_DATA_HOME = join(fx.home, ".local", "share")
  env.XDG_CACHE_HOME = join(fx.home, ".cache")
  env.TMPDIR = fx.temp
  env.TMP = fx.temp
  env.TEMP = fx.temp
  env.NO_COLOR = "1"
  return env
}

function pathVariants(base) {
  const variants = new Set([base, resolve(base)])
  try {
    variants.add(realpathSync(base))
  } catch {}
  return [...variants].sort((a, b) => b.length - a.length)
}

function normalizeString(value, base) {
  let out = value
  for (const variant of pathVariants(base)) {
    if (variant.length > 0) out = out.split(variant).join("<temp>")
  }
  return out
    .replace(/sha256:[0-9a-f]{64}/g, "<sha256>")
    .replace(/\bpid\s+\d+\b/g, "pid <pid>")
}

function normalizeValue(value, base) {
  if (typeof value === "string") return normalizeString(value, base)
  if (Array.isArray(value)) return value.map((item) => normalizeValue(item, base))
  if (value && typeof value === "object") {
    const out = {}
    for (const key of Object.keys(value)) {
      out[normalizeString(key, base)] = normalizeValue(value[key], base)
    }
    return out
  }
  return value
}

function assertJsonSame(actual, expected, label) {
  const a = jsonClone(actual)
  const e = jsonClone(expected)
  assert.deepEqual(a, e, `${label}: value mismatch`)
  assert.equal(JSON.stringify(a), JSON.stringify(e), `${label}: key order mismatch`)
}

function expectSnapshot(key, value, base) {
  const actual = normalizeValue(jsonClone(value), base)
  assert.ok(Object.hasOwn(EXPECTED, key), `missing frozen expected snapshot ${key}`)
  assertJsonSame(actual, EXPECTED[key], key)
  return actual
}

function runCli(fx, script, args) {
  return spawnSync(process.execPath, [join(repo, script), ...args], {
    cwd: repo,
    encoding: "utf8",
    env: envFor(fx),
  })
}

function expectCliSnapshot(key, result, base) {
  expectSnapshot(`${key}.exit`, result.status, base)
  expectSnapshot(`${key}.signal`, result.signal, base)
  expectSnapshot(`${key}.stderr`, normalizeString(result.stderr ?? "", base), base)
  assert.equal(typeof result.stdout, "string")
  assert.equal(
    result.stdout.endsWith("\n"),
    true,
    `${key}: stdout must end with newline: stdout=${JSON.stringify(result.stdout)} stderr=${JSON.stringify(result.stderr)}`,
  )
  expectSnapshot(`${key}.stdout`, JSON.parse(result.stdout), base)
}

function snapshotTree(root, base) {
  const entries = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const abs = join(current, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) {
        entries.push([name, "symlink", normalizeString(readlinkSync(abs), base)])
      } else if (entry.isDirectory()) {
        entries.push([name, "dir"])
        walk(abs, name)
      } else if (entry.isFile()) {
        if (name.startsWith(".peritia/activation/") && name.endsWith(".json")) {
          entries.push([name, "state-file"])
        } else {
          entries.push([name, "file", normalizeString(readFileSync(abs, "utf8"), base)])
        }
      } else {
        entries.push([name, "other"])
      }
    }
  }
  walk(root, "")
  return entries
}

function assertRecordDigest(record, label) {
  assert.match(record.digest, /^sha256:[0-9a-f]{64}$/, `${label}: digest format`)
  const { digest, ...base } = record
  assert.equal(digest, independentDigest(base), `${label}: independent digest domain`)
  assert.equal(digest, activation.activationDigest(base), `${label}: pure digest agreement`)
}

function readArtifacts(project, base) {
  const raw = {}
  const normalized = {}
  for (const name of ["backup", "receipt", "journal"]) {
    const file = join(project, ".peritia", "activation", `${name}.json`)
    if (!existsSync(file)) continue
    const value = JSON.parse(readFileSync(file, "utf8"))
    assertRecordDigest(value, `artifact ${name}`)
    if (value.postimage) {
      assert.equal(
        value.postimageDigest,
        independentDigest(value.postimage),
        `${name}: postimageDigest`,
      )
    }
    if (value.rollback) {
      assert.equal(
        value.rollback.postimageDigest,
        independentDigest(value.rollback.postimage),
        `${name}: rollback postimageDigest`,
      )
      assert.equal("digest" in value.rollback, false, `${name}: rollback has no digest field`)
    }
    raw[name] = value
    normalized[name] = normalizeValue(value, base)
  }
  return { raw, normalized }
}

function independentSkillDigest(dir) {
  const hash = createHash("sha256")
  const files = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const abs = join(current, entry.name)
      const relPath = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(abs, relPath)
      else if (entry.isFile()) files.push([relPath, abs])
    }
  }
  walk(dir, "")
  for (const [relPath, abs] of files) {
    hash.update(relPath)
    hash.update("\0")
    hash.update(readFileSync(abs))
    hash.update("\0")
  }
  return `sha256:${hash.digest("hex")}`
}

function independentObserveTarget(project, relTarget, expectedSkillId, managedTargets) {
  const root = HOST_ROOTS.find((candidate) => relTarget.startsWith(`${candidate}/`))
  if (!root) return { kind: "unknown", reason: "target is not in a project-local native host root" }
  let current = project
  let exists = true
  for (const segment of root.split("/")) {
    current = join(current, segment)
    let stat
    try {
      stat = lstatSync(current)
    } catch (error) {
      if (error?.code === "ENOENT") {
        exists = false
        continue
      }
      return { kind: "unknown", reason: String(error?.code ?? error?.message ?? error) }
    }
    if (stat.isSymbolicLink()) {
      return { kind: "unknown", reason: `${current} is a symlink; refusing to follow it` }
    }
    if (!stat.isDirectory()) return { kind: "unknown", reason: `${current} is not a directory` }
    let real
    try {
      real = realpathSync(current)
    } catch (error) {
      return { kind: "unknown", reason: `cannot resolve ${current}: ${error?.code ?? error?.message ?? error}` }
    }
    if (!(real === project || real.startsWith(`${project}/`))) {
      return { kind: "unknown", reason: `${current} resolves outside the project root` }
    }
  }
  if (!exists) return { kind: "missing" }
  const abs = join(project, relTarget)
  let stat
  try {
    stat = lstatSync(abs)
  } catch (error) {
    if (error?.code === "ENOENT") return { kind: "missing" }
    return { kind: "unknown", reason: String(error?.code ?? "unreadable target") }
  }
  if (stat.isSymbolicLink()) {
    let link = null
    try {
      link = readlinkSync(abs)
    } catch {
      link = null
    }
    let resolvedPath = null
    let symlinkExists = false
    let isSkillDirectory = false
    if (link !== null) {
      resolvedPath = resolve(dirname(abs), link)
      symlinkExists = existsSync(resolvedPath)
      if (symlinkExists) {
        try {
          isSkillDirectory =
            lstatSync(resolvedPath).isDirectory() && existsSync(join(resolvedPath, "SKILL.md"))
        } catch {
          isSkillDirectory = false
        }
      }
    }
    return {
      kind: "symlink",
      target: link,
      skillId: isSkillDirectory && resolvedPath ? resolvedPath.split("/").at(-1) : null,
      managed: managedTargets.has(relTarget),
      dangling: !symlinkExists,
    }
  }
  if (stat.isDirectory()) {
    return {
      kind: "directory",
      skillId: existsSync(join(abs, "SKILL.md")) ? expectedSkillId : null,
      unmanaged: true,
    }
  }
  if (stat.isFile()) return { kind: "file", unmanaged: true }
  return { kind: "unknown", reason: "unsupported filesystem entry type" }
}

function independentFacts(fx) {
  const profile = JSON.parse(readFileSync(join(fx.project, ".peritia", "profile.json"), "utf8"))
  const rawIndex = JSON.parse(readFileSync(fx.index, "utf8"))
  const capabilities = {}
  const ids = new Set()
  for (const name of Object.keys(rawIndex.scopes).sort()) {
    const scope = rawIndex.scopes[name]
    const list = (scope.skills ?? [])
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => item.trim())
    const sorted = [...new Set(list)].sort()
    capabilities[name] = sorted
    for (const id of sorted) ids.add(id)
  }
  const sortedIds = [...ids].sort()
  const skills = sortedIds.map((id) => {
    const dir = join(fx.skills, id)
    const present = existsSync(join(dir, "SKILL.md"))
    return {
      id,
      path: present ? dir : null,
      version: null,
      digest: present ? independentSkillDigest(dir) : null,
      dependencies: [],
    }
  })
  const packageVersion = JSON.parse(readFileSync(join(repo, "package.json"), "utf8")).version
  const identity = {}
  for (const meta of skills) {
    identity[meta.id] = { version: packageVersion, digest: meta.digest }
  }
  const managedTargets = new Set()
  const observed = { targets: {} }
  for (const meta of skills) {
    for (const root of HOST_ROOTS) {
      const relTarget = `${root}/${meta.id}`
      observed.targets[relTarget] = independentObserveTarget(
        fx.project,
        relTarget,
        meta.id,
        managedTargets,
      )
    }
  }
  return { profile, skills, capabilities, identity, observed, hosts: null }
}

function applyArgs(fx, digest, extra = []) {
  return [
    "--project",
    fx.project,
    "--skills",
    fx.skills,
    "--skills-index",
    fx.index,
    "--plan-digest",
    digest,
    "--yes",
    "--created-at",
    FIXED,
    "--json",
    ...extra,
  ]
}

function rollbackArgs(fx, extra = []) {
  return [
    "--project",
    fx.project,
    "--skills",
    fx.skills,
    "--skills-index",
    fx.index,
    "--created-at",
    ROLLBACK_FIXED,
    "--json",
    ...extra,
  ]
}

function planArgs(fx) {
  return [
    "--project",
    fx.project,
    "--skills",
    fx.skills,
    "--skills-index",
    fx.index,
    "--json",
  ]
}

function doctorArgs(fx) {
  return planArgs(fx)
}

test("independent plan oracle and frozen plan/apply/doctor/idempotent/rollback snapshots match", async () => {
  await withTemp("activation-adapter-parity-flows-", async (base) => {
    const fx = materialize(base)
    const facts = independentFacts(fx)
    const resolution = resolveCapabilityProfile(facts)
    assert.match(resolution.digest, /^sha256:[0-9a-f]{64}$/)
    assert.equal(resolution.plan.operations.length, 3)
    assert.equal(
      resolution.plan.operations.every((operation) => operation.action === "create-link"),
      true,
    )
    const initialTree = snapshotTree(fx.project, base)

    const planRun = runCli(fx, "scripts/capability-profile.mjs", planArgs(fx))
    expectCliSnapshot("plan", planRun, base)
    assert.equal(planRun.status, 0, planRun.stderr)
    const plan = JSON.parse(planRun.stdout)
    assert.equal(plan.digest, resolution.digest, "adapter plan must match independent resolver digest")
    assertJsonSame(
      normalizeValue(plan.plan, base),
      normalizeValue(resolution.plan, base),
      "adapter plan matches independent pure plan",
    )
    assert.deepEqual(snapshotTree(fx.project, base), initialTree, "plan must not write")

    const doctorFreshRun = runCli(fx, "scripts/project-doctor.mjs", doctorArgs(fx))
    assert.equal(doctorFreshRun.status, 0, doctorFreshRun.stderr)
    assert.equal(doctorFreshRun.stderr, "")
    const doctorFresh = JSON.parse(doctorFreshRun.stdout)
    expectSnapshot("doctorFresh.activation", doctorFresh.activation, base)
    assert.equal(doctorFresh.activation.status, "inactive")
    assert.equal(doctorFresh.activation.readOnly, true)
    assert.deepEqual(snapshotTree(fx.project, base), initialTree, "fresh doctor must not write")

    const applyRun = runCli(fx, "scripts/activation-apply.mjs", applyArgs(fx, plan.digest))
    expectCliSnapshot("apply", applyRun, base)
    assert.equal(applyRun.status, 0, applyRun.stderr)
    const applyResult = JSON.parse(applyRun.stdout)
    assert.equal(applyResult.status, "applied")
    assert.equal(applyResult.planDigest, resolution.digest)
    assert.equal(applyResult.computedPlanDigest, resolution.digest)

    const appliedTree = snapshotTree(fx.project, base)
    expectSnapshot("apply.filesystem", appliedTree, base)
    const applyArtifacts = readArtifacts(fx.project, base)
    expectSnapshot("apply.artifacts", applyArtifacts.raw, base)
    const backup = applyArtifacts.raw.backup
    const receipt = applyArtifacts.raw.receipt
    const journal = applyArtifacts.raw.journal
    assert.equal(backup.planDigest, resolution.digest)
    assert.equal(receipt.planDigest, resolution.digest)
    assert.equal(receipt.status, "applied")
    assert.equal(receipt.backupDigest, backup.digest)
    assert.equal(receipt.postimageDigest, independentDigest(receipt.postimage))
    assert.equal(journal.phase, "applied")
    assert.equal(journal.backupDigest, backup.digest)
    assert.equal(journal.planDigest, resolution.digest)
    assert.equal(journal.postimageDigest, independentDigest(journal.postimage))
    assert.equal(journal.postimageDigest, receipt.postimageDigest)
    assert.equal(applyResult.backupDigest, backup.digest)
    assert.equal(applyResult.receiptDigest, receipt.digest)
    const expectedTouched = resolution.plan.operations
      .filter((operation) => operation.action !== "skip" && operation.action !== "preserve")
      .map((operation) => ({
        target: operation.target,
        host: operation.host,
        skillId: operation.skillId,
        action: operation.action,
        source: operation.source,
      }))
    assert.deepEqual(
      normalizeValue(
        backup.targets.map(({ target, host, skillId, action, source }) => ({
          target,
          host,
          skillId,
          action,
          source,
        })),
        base,
      ),
      normalizeValue(expectedTouched, base),
      "backup targets match independent plan operations",
    )
    assert.equal(receipt.operations.length, resolution.plan.operations.length)
    for (const id of SKILL_IDS) {
      const target = join(fx.project, ".opencode", "skills", id)
      assert.equal(lstatSync(target).isSymbolicLink(), true, `${id} must be a symlink`)
      assert.equal(readlinkSync(target), join(fx.skills, id))
    }

    const repeatApplyRun = runCli(fx, "scripts/activation-apply.mjs", applyArgs(fx, plan.digest))
    expectCliSnapshot("repeatApply", repeatApplyRun, base)
    assert.equal(repeatApplyRun.status, 0, repeatApplyRun.stderr)
    assert.equal(JSON.parse(repeatApplyRun.stdout).status, "noop")
    assert.deepEqual(snapshotTree(fx.project, base), appliedTree, "repeat apply must not write")
    assert.deepEqual(readArtifacts(fx.project, base).raw, applyArtifacts.raw)

    const doctorAppliedRun = runCli(fx, "scripts/project-doctor.mjs", doctorArgs(fx))
    assert.equal(doctorAppliedRun.status, 0, doctorAppliedRun.stderr)
    assert.equal(doctorAppliedRun.stderr, "")
    const doctorApplied = JSON.parse(doctorAppliedRun.stdout)
    expectSnapshot("doctorApplied.activation", doctorApplied.activation, base)
    assert.equal(doctorApplied.activation.status, "applied")
    assert.equal(doctorApplied.activation.readOnly, true)
    assert.equal(doctorApplied.activation.journal.phase, "applied")
    assert.equal(doctorApplied.activation.targets.length, 3)
    assert.equal(
      doctorApplied.activation.targets.every(
        (item) => item.state === "applied-postimage" && item.verified === true,
      ),
      true,
    )
    assert.deepEqual(snapshotTree(fx.project, base), appliedTree, "applied doctor must not write")

    const rollbackRun = runCli(fx, "scripts/activation-rollback.mjs", rollbackArgs(fx))
    expectCliSnapshot("rollback", rollbackRun, base)
    assert.equal(rollbackRun.status, 0, rollbackRun.stderr)
    const rollbackResult = JSON.parse(rollbackRun.stdout)
    assert.equal(rollbackResult.status, "rolled_back")
    const rolledBackTree = snapshotTree(fx.project, base)
    expectSnapshot("rollback.filesystem", rolledBackTree, base)
    const rollbackArtifacts = readArtifacts(fx.project, base)
    expectSnapshot("rollback.artifacts", rollbackArtifacts.raw, base)
    assert.equal(rollbackArtifacts.raw.receipt.status, "rolled_back")
    assert.equal(rollbackArtifacts.raw.journal.phase, "rolled-back")
    assert.equal(
      rollbackArtifacts.raw.receipt.rollback.postimageDigest,
      independentDigest(rollbackArtifacts.raw.receipt.rollback.postimage),
    )
    assert.equal(rollbackArtifacts.raw.receipt.rollback.operations.length, 3)
    for (const id of SKILL_IDS) {
      assert.equal(existsSync(join(fx.project, ".opencode", "skills", id)), false)
    }
    assert.equal(existsSync(join(fx.project, ".peritia", "activation", "backup.json")), true)

    const repeatRollbackRun = runCli(fx, "scripts/activation-rollback.mjs", rollbackArgs(fx))
    expectCliSnapshot("repeatRollback", repeatRollbackRun, base)
    assert.equal(repeatRollbackRun.status, 0, repeatRollbackRun.stderr)
    assert.equal(JSON.parse(repeatRollbackRun.stdout).status, "noop")
    assert.deepEqual(snapshotTree(fx.project, base), rolledBackTree, "repeat rollback must not write")
    assert.deepEqual(readArtifacts(fx.project, base).raw, rollbackArtifacts.raw)
  })
})

test("refused, missing-approval, missing-receipt and unmanaged-target flows match frozen behavior", async () => {
  await withTemp("activation-adapter-parity-refused-", async (base) => {
    const refusedFx = materialize(join(base, "refused"))
    const facts = independentFacts(refusedFx)
    const resolution = resolveCapabilityProfile(facts)
    const before = snapshotTree(refusedFx.project, base)
    const wrongDigest = `sha256:${"0".repeat(64)}`
    const wrong = runCli(
      refusedFx,
      "scripts/activation-apply.mjs",
      applyArgs(refusedFx, wrongDigest),
    )
    expectCliSnapshot("refusedApply", wrong, base)
    assert.equal(wrong.status, 1, wrong.stderr)
    const wrongResult = JSON.parse(wrong.stdout)
    assert.equal(wrongResult.status, "refused")
    assert.equal(wrongResult.computedPlanDigest, resolution.digest)
    assert.deepEqual(snapshotTree(refusedFx.project, base), before, "refused apply must not write")
    assert.equal(existsSync(join(refusedFx.project, ".peritia", "activation")), false)

    const noYes = runCli(refusedFx, "scripts/activation-apply.mjs", [
      "--project",
      refusedFx.project,
      "--skills",
      refusedFx.skills,
      "--skills-index",
      refusedFx.index,
      "--plan-digest",
      resolution.digest,
      "--created-at",
      FIXED,
      "--json",
    ])
    expectCliSnapshot("refusedNoYes", noYes, base)
    assert.equal(noYes.status, 1, noYes.stderr)
    const noYesResult = JSON.parse(noYes.stdout)
    assert.equal(noYesResult.status, "refused")
    assert.equal(
      noYesResult.diagnostics.some((item) => item.code === "approval-not-confirmed"),
      true,
    )
    assert.deepEqual(snapshotTree(refusedFx.project, base), before)
    assert.equal(existsSync(join(refusedFx.project, ".peritia", "activation")), false)

    const missingRollback = runCli(
      refusedFx,
      "scripts/activation-rollback.mjs",
      rollbackArgs(refusedFx),
    )
    expectCliSnapshot("refusedRollbackMissingReceipt", missingRollback, base)
    assert.equal(missingRollback.status, 1, missingRollback.stderr)
    const missingResult = JSON.parse(missingRollback.stdout)
    assert.equal(missingResult.status, "refused")
    assert.equal(missingResult.diagnostics.some((item) => item.code === "receipt-missing"), true)
    assert.deepEqual(snapshotTree(refusedFx.project, base), before)

    // Unmanaged directory target is preserved (not planned/created) and
    // unmanaged symlink conflict is refused without overwriting either.
    const unmanagedFx = materialize(join(base, "unmanaged"))
    const alphaTarget = join(unmanagedFx.project, ".opencode", "skills", SKILL_IDS[0])
    mkdirSync(alphaTarget, { recursive: true })
    writeFileSync(join(alphaTarget, "SKILL.md"), skillBody(SKILL_IDS[0]))
    writeFileSync(join(alphaTarget, "custom.txt"), "unmanaged custom content\n")
    const unmanagedBefore = snapshotTree(unmanagedFx.project, base)
    const unmanagedPlanRun = runCli(
      unmanagedFx,
      "scripts/capability-profile.mjs",
      planArgs(unmanagedFx),
    )
    expectCliSnapshot("unmanagedPlan", unmanagedPlanRun, base)
    assert.equal(unmanagedPlanRun.status, 0, unmanagedPlanRun.stderr)
    const unmanagedPlan = JSON.parse(unmanagedPlanRun.stdout)
    assert.deepEqual(snapshotTree(unmanagedFx.project, base), unmanagedBefore)
    assert.equal(
      unmanagedPlan.plan.operations.some(
        (operation) =>
          operation.target === `.opencode/skills/${SKILL_IDS[0]}` &&
          operation.action === "preserve",
      ),
      true,
      "unmanaged directory must be preserved, not created",
    )
    const unmanagedApplyRun = runCli(
      unmanagedFx,
      "scripts/activation-apply.mjs",
      applyArgs(unmanagedFx, unmanagedPlan.digest),
    )
    expectCliSnapshot("unmanagedApply", unmanagedApplyRun, base)
    assert.equal(unmanagedApplyRun.status, 0, unmanagedApplyRun.stderr)
    const unmanagedApply = JSON.parse(unmanagedApplyRun.stdout)
    assert.equal(unmanagedApply.status, "applied")
    assert.equal(unmanagedApply.summary.created, 2)
    assert.equal(unmanagedApply.summary.preserved, 1)
    const unmanagedAppliedTree = snapshotTree(unmanagedFx.project, base)
    expectSnapshot("unmanagedApply.filesystem", unmanagedAppliedTree, base)
    assert.equal(readFileSync(join(alphaTarget, "custom.txt"), "utf8"), "unmanaged custom content\n")
    const betaTarget = join(unmanagedFx.project, ".opencode", "skills", SKILL_IDS[1])
    const gammaTarget = join(unmanagedFx.project, ".opencode", "skills", SKILL_IDS[2])
    assert.equal(lstatSync(betaTarget).isSymbolicLink(), true)
    assert.equal(lstatSync(gammaTarget).isSymbolicLink(), true)
    const unmanagedRollback = runCli(
      unmanagedFx,
      "scripts/activation-rollback.mjs",
      rollbackArgs(unmanagedFx),
    )
    expectCliSnapshot("unmanagedRollback", unmanagedRollback, base)
    assert.equal(unmanagedRollback.status, 0, unmanagedRollback.stderr)
    assert.equal(JSON.parse(unmanagedRollback.stdout).status, "rolled_back")
    expectSnapshot("unmanagedRollback.filesystem", snapshotTree(unmanagedFx.project, base), base)
    assert.equal(readFileSync(join(alphaTarget, "custom.txt"), "utf8"), "unmanaged custom content\n")
    assert.equal(existsSync(betaTarget), false)
    assert.equal(existsSync(gammaTarget), false)

    const conflictFx = materialize(join(base, "conflict"))
    const conflictTarget = join(conflictFx.project, ".opencode", "skills", SKILL_IDS[1])
    mkdirSync(dirname(conflictTarget), { recursive: true })
    const outsideSkill = join(conflictFx.base, "other-skill")
    mkdirSync(outsideSkill, { recursive: true })
    writeFileSync(join(outsideSkill, "SKILL.md"), skillBody("other-skill"))
    symlinkSync(outsideSkill, conflictTarget)
    const conflictBefore = snapshotTree(conflictFx.project, base)
    const conflictPlanRun = runCli(
      conflictFx,
      "scripts/capability-profile.mjs",
      planArgs(conflictFx),
    )
    expectCliSnapshot("unmanagedConflictPlan", conflictPlanRun, base)
    assert.equal(conflictPlanRun.status, 1, conflictPlanRun.stderr)
    const conflictDigest = JSON.parse(conflictPlanRun.stdout).digest
    assert.deepEqual(snapshotTree(conflictFx.project, base), conflictBefore)
    const conflictApplyRun = runCli(
      conflictFx,
      "scripts/activation-apply.mjs",
      applyArgs(conflictFx, conflictDigest),
    )
    expectCliSnapshot("unmanagedConflictApply", conflictApplyRun, base)
    assert.equal(conflictApplyRun.status, 1, conflictApplyRun.stderr)
    const conflictApply = JSON.parse(conflictApplyRun.stdout)
    assert.equal(conflictApply.status, "refused")
    assert.equal(conflictApply.diagnostics.some((item) => item.code === "plan-conflict"), true)
    assert.deepEqual(snapshotTree(conflictFx.project, base), conflictBefore)
    assert.equal(lstatSync(conflictTarget).isSymbolicLink(), true)
    assert.equal(readlinkSync(conflictTarget), outsideSkill)
  })
})

test("corrupt, incompatible, stale and unsafe-path state fail closed with explicit diagnostics", async () => {
  await withTemp("activation-adapter-parity-state-", async (base) => {
    const corruptFx = materialize(join(base, "corrupt"))
    mkdirSync(join(corruptFx.project, ".peritia", "activation"), { recursive: true })
    writeFileSync(join(corruptFx.project, ".peritia", "activation", "receipt.json"), "{ not json")
    const corruptBefore = snapshotTree(corruptFx.project, base)
    const corrupt = runCli(corruptFx, "scripts/activation-rollback.mjs", rollbackArgs(corruptFx))
    expectSnapshot("corruptReceipt.exit", corrupt.status, base)
    expectSnapshot("corruptReceipt.stderr", normalizeString(corrupt.stderr, base), base)
    assert.equal(corrupt.status, 2)
    assert.match(corrupt.stderr, /malformed activation receipt|cannot parse activation receipt/)
    assert.deepEqual(snapshotTree(corruptFx.project, base), corruptBefore)

    const futureFx = materialize(join(base, "future"))
    mkdirSync(join(futureFx.project, ".peritia", "activation"), { recursive: true })
    writeFileSync(
      join(futureFx.project, ".peritia", "activation", "receipt.json"),
      `${JSON.stringify({ kind: "activation-receipt", version: "9.9.9" }, null, 2)}\n`,
    )
    const futureBefore = snapshotTree(futureFx.project, base)
    const future = runCli(futureFx, "scripts/activation-apply.mjs", applyArgs(futureFx, `sha256:${"1".repeat(64)}`))
    expectSnapshot("futureReceipt.exit", future.status, base)
    expectSnapshot("futureReceipt.stderr", normalizeString(future.stderr, base), base)
    assert.equal(future.status, 2)
    assert.match(
      future.stderr,
      /version-incompatible|malformed activation receipt|cannot parse activation receipt/,
    )
    assert.deepEqual(snapshotTree(futureFx.project, base), futureBefore)

    const staleFx = materialize(join(base, "stale"))
    const stalePlan = runCli(staleFx, "scripts/capability-profile.mjs", planArgs(staleFx))
    assert.equal(stalePlan.status, 0, stalePlan.stderr)
    const staleDigest = JSON.parse(stalePlan.stdout).digest
    const staleApply = runCli(staleFx, "scripts/activation-apply.mjs", applyArgs(staleFx, staleDigest))
    assert.equal(staleApply.status, 0, staleApply.stderr)
    rmSync(join(staleFx.project, ".peritia", "activation", "journal.json"), { force: true })
    const receiptFile = join(staleFx.project, ".peritia", "activation", "receipt.json")
    const receipt = JSON.parse(readFileSync(receiptFile, "utf8"))
    receipt.backupDigest = `sha256:${"3".repeat(64)}`
    delete receipt.digest
    receipt.digest = independentDigest(receipt)
    writeFileSync(receiptFile, `${JSON.stringify(receipt, null, 2)}\n`)
    const staleBefore = snapshotTree(staleFx.project, base)
    const staleRollback = runCli(staleFx, "scripts/activation-rollback.mjs", rollbackArgs(staleFx))
    expectCliSnapshot("staleReceiptRollback", staleRollback, base)
    assert.equal(staleRollback.status, 1, staleRollback.stderr)
    const staleResult = JSON.parse(staleRollback.stdout)
    assert.equal(staleResult.status, "refused")
    assert.equal(staleResult.diagnostics.some((item) => item.code === "backup-mismatch"), true)
    assert.equal(staleResult.diagnostics.some((item) => item.code === "receipt-malformed"), false)
    assert.deepEqual(snapshotTree(staleFx.project, base), staleBefore, "stale rollback must not write")

    const driftFx = materialize(join(base, "drift"))
    const driftPlan = runCli(driftFx, "scripts/capability-profile.mjs", planArgs(driftFx))
    assert.equal(driftPlan.status, 0, driftPlan.stderr)
    const driftDigest = JSON.parse(driftPlan.stdout).digest
    const driftApply = runCli(driftFx, "scripts/activation-apply.mjs", applyArgs(driftFx, driftDigest))
    assert.equal(driftApply.status, 0, driftApply.stderr)
    const alphaLink = join(driftFx.project, ".opencode", "skills", SKILL_IDS[0])
    rmSync(alphaLink, { force: true })
    symlinkSync(join(driftFx.skills, SKILL_IDS[1]), alphaLink)
    const driftBefore = snapshotTree(driftFx.project, base)
    const driftRollback = runCli(driftFx, "scripts/activation-rollback.mjs", rollbackArgs(driftFx))
    expectCliSnapshot("driftRollback", driftRollback, base)
    assert.equal(driftRollback.status, 1, driftRollback.stderr)
    assert.equal(
      JSON.parse(driftRollback.stdout).diagnostics.some((item) => item.code === "rollback-drift"),
      true,
    )
    assert.deepEqual(snapshotTree(driftFx.project, base), driftBefore)

    const unsafeFx = materialize(join(base, "unsafe"))
    const outside = join(unsafeFx.base, "outside-state")
    mkdirSync(outside, { recursive: true })
    writeFileSync(join(outside, "sentinel.txt"), "outside untouched\n")
    const outsideBefore = snapshotTree(outside, base)
    symlinkSync(outside, join(unsafeFx.project, ".peritia", "activation"))
    const unsafeBefore = snapshotTree(unsafeFx.project, base)
    const unsafeRollback = runCli(
      unsafeFx,
      "scripts/activation-rollback.mjs",
      rollbackArgs(unsafeFx),
    )
    expectCliSnapshot("unsafeStateRollback", unsafeRollback, base)
    assert.equal(unsafeRollback.status, 1, unsafeRollback.stderr)
    assert.equal(JSON.parse(unsafeRollback.stdout).status, "refused")
    assert.deepEqual(snapshotTree(unsafeFx.project, base), unsafeBefore)
    assert.deepEqual(snapshotTree(outside, base), outsideBefore, "state symlink escape untouched")
  })
})

test("injected ENOSPC/EACCES, mid-apply interruption, compensation and partial-restoration faults report observed state", async () => {
  await withTemp("activation-adapter-parity-faults-", async (base) => {
    const make = (name) => {
      const fx = materialize(join(base, name))
      const plan = runCli(fx, "scripts/capability-profile.mjs", planArgs(fx))
      assert.equal(plan.status, 0, plan.stderr)
      return { fx, digest: JSON.parse(plan.stdout).digest }
    }
    const optionsFor = (fx, digest) => ({
      project: fx.project,
      profile: join(fx.project, ".peritia", "profile.json"),
      skills: fx.skills,
      skillsIndex: fx.index,
      planDigest: digest,
      yes: true,
      createdAt: FIXED,
    })

    // ENOSPC on the first journal write fails closed before mutation; the
    // durability hook observes fsync/parent-fsync reporting.
    const enospc = make("enospc")
    const enospcWrites = []
    const enospcResult = await activationIo.runActivationApply(
      optionsFor(enospc.fx, enospc.digest),
      {
        hooks: {
          beforeWrite({ kind, path }) {
            if (kind === "journal" && path === activation.ACTIVATION_JOURNAL_PATH) {
              const error = new Error("injected ENOSPC while writing journal")
              error.code = "ENOSPC"
              throw error
            }
          },
          afterWrite({ kind, fsynced, parentFsyncSupported, parentFsyncError }) {
            enospcWrites.push({ kind, fsynced, parentFsyncSupported, parentFsyncError })
          },
        },
      },
    )
    expectSnapshot("enospc.result", enospcResult, base)
    assert.equal(enospcResult.status, "failed")
    assert.equal(enospcResult.recovery.outcome, "verified")
    assert.deepEqual(enospcResult.recovery.affectedTargets, [])
    assert.equal(existsSync(join(enospc.fx.project, ".opencode")), false)
    assert.equal(existsSync(join(enospc.fx.project, ".peritia", "activation", "backup.json")), false)
    assert.equal(existsSync(join(enospc.fx.project, ".peritia", "activation", "journal.json")), false)
    expectSnapshot("enospc.artifacts", readArtifacts(enospc.fx.project, base).raw, base)
    expectSnapshot("enospc.filesystem", snapshotTree(enospc.fx.project, base), base)
    assert.equal(
      enospcWrites.some((entry) => entry.kind === "journal" || entry.kind === "backup"),
      false,
      "journal-before-write failure writes no journal or backup",
    )
    assert.equal(
      enospcWrites.some(
        (entry) =>
          entry.kind === "receipt" &&
          entry.fsynced === true &&
          typeof entry.parentFsyncSupported === "boolean" &&
          (entry.parentFsyncSupported
            ? entry.parentFsyncError === null
            : typeof entry.parentFsyncError === "string"),
      ),
      true,
      "failure receipt reports fsync/parent-fsync durability honestly",
    )

    // EACCES on backup write fails closed before any target mutation.
    const eacces = make("eacces")
    const eaccesResult = await activationIo.runActivationApply(
      optionsFor(eacces.fx, eacces.digest),
      {
        hooks: {
          beforeWrite({ kind }) {
            if (kind === "backup") {
              const error = new Error("injected EACCES while writing backup")
              error.code = "EACCES"
              throw error
            }
          },
        },
      },
    )
    expectSnapshot("eacces.result", eaccesResult, base)
    assert.equal(eaccesResult.status, "failed")
    assert.equal(eaccesResult.recovery.outcome, "verified")
    assert.deepEqual(eaccesResult.recovery.affectedTargets, [])
    assert.equal(existsSync(join(eacces.fx.project, ".opencode")), false)
    expectSnapshot("eacces.artifacts", readArtifacts(eacces.fx.project, base).raw, base)
    expectSnapshot("eacces.filesystem", snapshotTree(eacces.fx.project, base), base)

    // Mid-apply interruption compensates touched targets and reports verified.
    const mid = make("mid")
    const midResult = await activationIo.runActivationApply(optionsFor(mid.fx, mid.digest), {
      hooks: {
        afterOperation({ index }) {
          if (index === 1) throw new Error("injected interruption after operation 1")
        },
      },
    })
    expectSnapshot("mid.result", midResult, base)
    assert.equal(midResult.status, "failed")
    assert.equal(midResult.recovery.outcome, "verified")
    assert.deepEqual(midResult.recovery.affectedTargets, [])
    const midArtifacts = readArtifacts(mid.fx.project, base)
    expectSnapshot("mid.artifacts", midArtifacts.raw, base)
    assert.equal(midArtifacts.raw.receipt.status, "failed")
    assert.equal(midArtifacts.raw.receipt.recovery.outcome, "verified")
    assert.equal(midArtifacts.raw.journal.phase, "failed")
    expectSnapshot("mid.filesystem", snapshotTree(mid.fx.project, base), base)
    assert.equal(
      snapshotTree(mid.fx.project, base).some(
        ([name, kind]) => kind === "symlink" && name.startsWith(".opencode/skills/"),
      ),
      false,
    )

    // Compensation failure reports recovery-required and preserves observed state.
    const compensation = make("compensation")
    const compensationResult = await activationIo.runActivationApply(
      optionsFor(compensation.fx, compensation.digest),
      {
        hooks: {
          afterOperation({ index }) {
            if (index === 1) throw new Error("injected mid-apply failure")
          },
          beforeCompensation({ target }) {
            if (target === `.opencode/skills/${SKILL_IDS[0]}`) {
              throw new Error("injected compensation failure")
            }
          },
        },
      },
    )
    expectSnapshot("compensation.result", compensationResult, base)
    assert.equal(compensationResult.status, "failed")
    assert.equal(compensationResult.recovery.outcome, "recovery-required")
    assert.equal(
      compensationResult.recovery.affectedTargets.includes(`.opencode/skills/${SKILL_IDS[0]}`),
      true,
    )
    assert.equal(
      compensationResult.recovery.errors.some((item) => /injected compensation failure/.test(item)),
      true,
    )
    const compensationArtifacts = readArtifacts(compensation.fx.project, base)
    expectSnapshot("compensation.artifacts", compensationArtifacts.raw, base)
    assert.equal(compensationArtifacts.raw.receipt.status, "failed")
    assert.equal(compensationArtifacts.raw.receipt.recovery.outcome, "recovery-required")
    assert.equal(compensationArtifacts.raw.journal.phase, "failed")
    expectSnapshot("compensation.filesystem", snapshotTree(compensation.fx.project, base), base)
    assert.equal(
      lstatSync(join(compensation.fx.project, ".opencode", "skills", SKILL_IDS[0])).isSymbolicLink(),
      true,
      "failed compensation leaves observed symlink rather than claiming restoration",
    )

    // Partial rollback restoration failure reports observed recovery-required.
    const partial = make("partial")
    const partialApplied = await activationIo.runActivationApply(
      optionsFor(partial.fx, partial.digest),
    )
    assert.equal(partialApplied.status, "applied")
    const partialResult = await activationIo.runActivationRollback(
      {
        project: partial.fx.project,
        profile: join(partial.fx.project, ".peritia", "profile.json"),
        skills: partial.fx.skills,
        skillsIndex: partial.fx.index,
        createdAt: ROLLBACK_FIXED,
      },
      {
        hooks: {
          afterOperation({ index }) {
            if (index === 1) throw new Error("injected partial rollback failure")
          },
          beforeCompensation({ target }) {
            if (target === `.opencode/skills/${SKILL_IDS[0]}`) {
              throw new Error("injected rollback compensation failure")
            }
          },
        },
      },
    )
    expectSnapshot("partialRollback.result", partialResult, base)
    assert.equal(partialResult.status, "failed")
    assert.equal(partialResult.recovery.outcome, "recovery-required")
    assert.equal(
      partialResult.recovery.affectedTargets.includes(`.opencode/skills/${SKILL_IDS[0]}`),
      true,
    )
    const partialArtifacts = readArtifacts(partial.fx.project, base)
    expectSnapshot("partialRollback.artifacts", partialArtifacts.raw, base)
    assert.equal(partialArtifacts.raw.receipt.status, "applied")
    assert.equal(partialArtifacts.raw.journal.phase, "failed")
    expectSnapshot("partialRollback.filesystem", snapshotTree(partial.fx.project, base), base)
    assert.equal(
      existsSync(join(partial.fx.project, ".opencode", "skills", SKILL_IDS[0])),
      false,
      "removed target is observed as partial restoration, not claimed restored",
    )
    assert.equal(
      lstatSync(join(partial.fx.project, ".opencode", "skills", SKILL_IDS[1])).isSymbolicLink(),
      true,
    )
  })
})

test("parent swap/symlink escape is refused before mutation with outside state untouched", async () => {
  await withTemp("activation-adapter-parity-swap-", async (base) => {
    const fx = materialize(base)
    const plan = runCli(fx, "scripts/capability-profile.mjs", planArgs(fx))
    assert.equal(plan.status, 0, plan.stderr)
    const digest = JSON.parse(plan.stdout).digest
    const outside = join(base, "outside")
    mkdirSync(outside, { recursive: true })
    writeFileSync(join(outside, "sentinel.txt"), "outside must stay untouched\n")
    const outsideBefore = snapshotTree(outside, base)
    const opened = join(fx.project, ".opencode")
    const moved = join(fx.project, ".opencode-moved")
    const result = await activationIo.runActivationApply(
      {
        project: fx.project,
        profile: join(fx.project, ".peritia", "profile.json"),
        skills: fx.skills,
        skillsIndex: fx.index,
        planDigest: digest,
        yes: true,
        createdAt: FIXED,
      },
      {
        hooks: {
          beforeOperation({ index }) {
            if (index !== 0) return
            renameSync(opened, moved)
            symlinkSync(outside, opened)
          },
        },
      },
    )
    expectSnapshot("parentSwap.result", result, base)
    assert.equal(result.status, "failed")
    assert.equal(result.recovery.outcome, "recovery-required")
    assert.equal(
      result.diagnostics.some((item) => item.code === "revalidation-failed"),
      true,
    )
    assert.equal(result.diagnostics.some((item) => item.code === "apply-failed"), true)
    assert.deepEqual(snapshotTree(outside, base), outsideBefore, "symlink-escaped parent untouched")
    assert.equal(existsSync(join(outside, "skills")), false)
    expectSnapshot("parentSwap.filesystem", snapshotTree(fx.project, base), base)
  })
})

test("real subprocess SIGKILL interruption leaves durable journal/stale lock and rollback recovers idempotently", async () => {
  await withTemp("activation-adapter-parity-kill-", async (base) => {
    const fx = materialize(base)
    const plan = runCli(fx, "scripts/capability-profile.mjs", planArgs(fx))
    assert.equal(plan.status, 0, plan.stderr)
    const digest = JSON.parse(plan.stdout).digest
    const ioUrl = pathToFileURL(join(here, "activation-io.mjs")).href
    const childCode = `
import { runActivationApply } from ${JSON.stringify(ioUrl)}
await runActivationApply(
  {
    project: process.env.PERITIA_TEST_PROJECT,
    profile: process.env.PERITIA_TEST_PROFILE,
    skills: process.env.PERITIA_TEST_SKILLS,
    skillsIndex: process.env.PERITIA_TEST_SKILLS_INDEX,
    planDigest: process.env.PERITIA_TEST_DIGEST,
    yes: true,
    createdAt: ${JSON.stringify(FIXED)},
  },
  {
    hooks: {
      afterOperation({ index }) {
        if (index === 0) process.kill(process.pid, "SIGKILL")
      },
    },
  },
)
`
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", childCode], {
      cwd: repo,
      encoding: "utf8",
      env: {
        ...envFor(fx),
        PERITIA_TEST_PROJECT: fx.project,
        PERITIA_TEST_PROFILE: join(fx.project, ".peritia", "profile.json"),
        PERITIA_TEST_SKILLS: fx.skills,
        PERITIA_TEST_SKILLS_INDEX: fx.index,
        PERITIA_TEST_DIGEST: digest,
      },
    })
    assert.equal(child.signal, "SIGKILL", child.stderr)
    const journal = JSON.parse(
      readFileSync(join(fx.project, ".peritia", "activation", "journal.json"), "utf8"),
    )
    assertRecordDigest(journal, "killed journal")
    assert.equal(journal.phase, "mutating")
    assert.equal(
      existsSync(join(fx.project, ".peritia", "activation", "backup.json")),
      true,
    )
    assert.equal(
      existsSync(join(fx.project, ".peritia", "activation", "receipt.json")),
      false,
    )
    assert.equal(
      lstatSync(join(fx.project, ".opencode", "skills", SKILL_IDS[0])).isSymbolicLink(),
      true,
    )
    assert.equal(
      existsSync(join(fx.project, ".peritia", "activation", "lock", "owner.json")),
      true,
      "killed holder leaves stale lock",
    )
    const killedTree = snapshotTree(fx.project, base)
    expectSnapshot("kill.filesystem", killedTree, base)

    const doctorBefore = snapshotTree(fx.project, base)
    const doctorRun = runCli(fx, "scripts/project-doctor.mjs", doctorArgs(fx))
    assert.equal(doctorRun.status, 0, doctorRun.stderr)
    assert.equal(doctorRun.stderr, "")
    const doctor = JSON.parse(doctorRun.stdout)
    expectSnapshot("kill.doctor.activation", doctor.activation, base)
    assert.equal(doctor.activation.status, "incomplete-journal")
    assert.equal(doctor.activation.readOnly, true)
    assert.equal(doctor.activation.journal.phase, "mutating")
    assert.equal(doctor.activation.journal.incomplete, true)
    assert.deepEqual(doctor.activation.affectedTargets, [`.opencode/skills/${SKILL_IDS[0]}`])
    assert.deepEqual(snapshotTree(fx.project, base), doctorBefore, "doctor never recovers")

    const rollback = runCli(fx, "scripts/activation-rollback.mjs", rollbackArgs(fx))
    expectCliSnapshot("kill.rollback", rollback, base)
    assert.equal(rollback.status, 0, rollback.stderr)
    const recovered = JSON.parse(rollback.stdout)
    assert.equal(["rolled_back", "noop"].includes(recovered.status), true)
    const restoredTree = snapshotTree(fx.project, base)
    expectSnapshot("kill.recovered.filesystem", restoredTree, base)
    assert.equal(existsSync(join(fx.project, ".opencode", "skills", SKILL_IDS[0])), false)
    assert.equal(
      existsSync(join(fx.project, ".peritia", "activation", "lock", "owner.json")),
      false,
      "stale lock reclaimed and released",
    )
    const recoveredArtifacts = readArtifacts(fx.project, base)
    expectSnapshot("kill.recovered.artifacts", recoveredArtifacts.raw, base)
    assert.equal(recoveredArtifacts.raw.journal.phase, "rolled-back")

    const repeat = runCli(fx, "scripts/activation-rollback.mjs", rollbackArgs(fx))
    expectCliSnapshot("kill.repeatRollback", repeat, base)
    assert.equal(repeat.status, 0, repeat.stderr)
    assert.equal(JSON.parse(repeat.stdout).status, "noop")
    assert.deepEqual(snapshotTree(fx.project, base), restoredTree)
  })
})

function waitChild(child) {
  return new Promise((resolveResult) => {
    let stderr = ""
    if (child.stderr) {
      child.stderr.on("data", (chunk) => {
        stderr += String(chunk)
      })
    }
    let settled = false
    const finish = (result) => {
      if (settled) return
      settled = true
      resolveResult(result)
    }
    if (child.exitCode !== null || child.signalCode !== null) {
      finish({ code: child.exitCode, signal: child.signalCode, stderr })
      return
    }
    child.once("exit", (code, signal) => finish({ code, signal, stderr }))
    child.once("error", (error) =>
      finish({ code: null, signal: null, stderr: `${stderr}${error.message}` }),
    )
  })
}

test("concurrent holder subprocess refuses apply/rollback with lock-busy and zero changes, then completes", async () => {
  await withTemp("activation-adapter-parity-lock-", async (base) => {
    const fx = materialize(base)
    const plan = runCli(fx, "scripts/capability-profile.mjs", planArgs(fx))
    assert.equal(plan.status, 0, plan.stderr)
    const digest = JSON.parse(plan.stdout).digest
    const ioUrl = pathToFileURL(join(here, "activation-io.mjs")).href
    const holderScript = join(base, "lock-holder.mjs")
    writeFileSync(
      holderScript,
      `import { existsSync, writeFileSync } from "node:fs"
import { runActivationApply } from ${JSON.stringify(ioUrl)}
const [project, digest, ready, release, resultPath, createdAt, profile, skills, skillsIndex] = process.argv.slice(2)
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
const result = await runActivationApply(
  { project, profile, skills, skillsIndex, planDigest: digest, yes: true, createdAt },
  {
    hooks: {
      beforeOperation({ index }) {
        if (index !== 0) return
        writeFileSync(ready, "ready")
        const start = Date.now()
        while (!existsSync(release)) {
          wait(10)
          if (Date.now() - start > 20000) throw new Error("holder wait timeout")
        }
      },
    },
  },
)
writeFileSync(resultPath, JSON.stringify(result))
process.exit(result.status === "applied" || result.status === "noop" ? 0 : 1)
`,
    )
    const ready = join(base, "ready")
    const release = join(base, "release")
    const resultPath = join(base, "holder-result.json")
    const holder = spawn(
      process.execPath,
      [
        holderScript,
        fx.project,
        digest,
        ready,
        release,
        resultPath,
        FIXED,
        join(fx.project, ".peritia", "profile.json"),
        fx.skills,
        fx.index,
      ],
      { cwd: repo, env: envFor(fx), stdio: ["ignore", "ignore", "pipe"] },
    )
    const holderDone = waitChild(holder)
    try {
      const deadline = Date.now() + 10000
      while (!existsSync(ready) && Date.now() < deadline) await delay(10)
      assert.equal(existsSync(ready), true, "holder must acquire lock and reach hook")
      const heldBefore = snapshotTree(fx.project, base)
      expectSnapshot("concurrent.heldFilesystem", heldBefore, base)
      const busyApply = runCli(fx, "scripts/activation-apply.mjs", applyArgs(fx, digest))
      expectCliSnapshot("concurrent.applyRefused", busyApply, base)
      assert.equal(busyApply.status, 1, busyApply.stderr)
      const busyApplyResult = JSON.parse(busyApply.stdout)
      assert.equal(busyApplyResult.status, "refused")
      assert.equal(busyApplyResult.diagnostics.some((item) => item.code === "lock-busy"), true)
      assert.deepEqual(snapshotTree(fx.project, base), heldBefore, "concurrent apply must not write")
      const busyRollback = runCli(
        fx,
        "scripts/activation-rollback.mjs",
        rollbackArgs(fx),
      )
      expectCliSnapshot("concurrent.rollbackRefused", busyRollback, base)
      assert.equal(busyRollback.status, 1, busyRollback.stderr)
      const busyRollbackResult = JSON.parse(busyRollback.stdout)
      assert.equal(busyRollbackResult.status, "refused")
      assert.equal(busyRollbackResult.diagnostics.some((item) => item.code === "lock-busy"), true)
      assert.deepEqual(snapshotTree(fx.project, base), heldBefore, "concurrent rollback must not write")
      writeFileSync(release, "go")
      const outcome = await holderDone
      assert.equal(outcome.code, 0, outcome.stderr)
      assert.equal(outcome.signal, null)
      const holderResult = JSON.parse(readFileSync(resultPath, "utf8"))
      assert.equal(holderResult.status, "applied")
      assert.equal(existsSync(join(fx.project, ".peritia", "activation", "lock")), false)
      expectSnapshot("concurrent.appliedFilesystem", snapshotTree(fx.project, base), base)
    } finally {
      writeFileSync(release, "go")
      if (holder.exitCode === null && holder.signalCode === null) holder.kill("SIGKILL")
      await holderDone
    }
  })
})

function findPinnedDependencyCruiser() {
  let dir = repo
  while (true) {
    const candidate = join(dir, "node_modules", "dependency-cruiser", "bin", "dependency-cruiser.mjs")
    if (existsSync(candidate)) return candidate
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  throw new Error(
    `pinned local dependency-cruiser was not found under node_modules from ${repo}; run npm ci --ignore-scripts --no-audit --no-fund`,
  )
}

function writeBoundaryFixture(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    const full = join(root, rel)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, text)
  }
}

function boundaryFixtureFiles(overrides = {}) {
  return {
    ".dependency-cruiser.mjs": readFileSync(join(repo, ".dependency-cruiser.mjs"), "utf8"),
    "tsconfig.json": readFileSync(join(repo, "tsconfig.json"), "utf8"),
    "package.json": '{"type":"module"}\n',
    "src/kernel/contracts/a.ts": "export const a = 1\n",
    "src/capabilities/profiles/model.ts": "export const m = 1\n",
    "src/capabilities/profiles/activation/model.ts":
      'import { m } from "../model.ts"\nimport { a } from "../../../kernel/contracts/a.ts"\nexport const x = m + a\n',
    "src/adapters/activation/effect.ts":
      'import { createHash } from "node:crypto"\nimport { readFileSync } from "node:fs"\nimport { join } from "node:path"\nimport { x } from "../../capabilities/profiles/activation/model.ts"\nimport { m } from "../../capabilities/profiles/model.ts"\nimport { a } from "../../kernel/contracts/a.ts"\nexport const e = () => join(String(x + m + a + readFileSync), createHash("sha256").update("x").digest("hex"))\n',
    "src/adapters/activation/use.ts":
      'import { e } from "./effect.ts"\nexport const use = e\n',
    ...overrides,
  }
}

test("adapter-purity boundary rule is strict and positive/negative fixtures resolve real edges", async (t) => {
  const rules = boundaryConfig.forbidden
  const names = rules.map((rule) => rule.name)
  assert.equal(new Set(names).size, names.length, "boundary rule names must be unique")
  for (const rule of rules) assert.equal(rule.severity, "error", `${rule.name} must be strict`)
  const adapterPurity = rules.find((rule) => rule.name === "adapter-purity")
  assert.ok(adapterPurity, "adapter-purity rule must exist")
  assert.equal(adapterPurity.from.path, "^src/adapters/")
  assert.deepEqual(adapterPurity.to.pathNot, [
    "^src/adapters/",
    "^src/capabilities/",
    "^src/kernel/",
    "^crypto$",
    "^node:crypto$",
    "^fs$",
    "^node:fs$",
    "^os$",
    "^node:os$",
    "^path$",
    "^node:path$",
    "^url$",
    "^node:url$",
  ])
  const capabilityPurity = rules.find((rule) => rule.name === "capability-purity")
  assert.ok(capabilityPurity, "capability-purity rule must remain")
  assert.deepEqual(capabilityPurity.to.pathNot, [
    "^src/capabilities/",
    "^src/kernel/",
    "^crypto$",
    "^node:crypto$",
  ])

  const dcBin = findPinnedDependencyCruiser()
  const root = mkdtempSync(join(tmpdir(), "activation-adapter-parity-boundary-"))
  try {
    const writeCase = (name, overrides = {}) => {
      const dir = join(root, name)
      writeBoundaryFixture(dir, boundaryFixtureFiles(overrides))
      return dir
    }
    const runBoundary = (cwd) =>
      spawnSync(
        process.execPath,
        [dcBin, "--config", ".dependency-cruiser.mjs", "src"],
        { cwd, encoding: "utf8" },
      )
    const positive = runBoundary(writeCase("positive"))
    const positiveOutput = `${positive.stdout ?? ""}${positive.stderr ?? ""}`
    assert.equal(positive.status, 0, positiveOutput)
    assert.match(positiveOutput, /no dependency violations found/)

    const cases = [
      {
        name: "adapter-script",
        override: {
          "scripts/lib/domain.mjs": "export const d = 1\n",
          "src/adapters/activation/bad-script.ts":
            'import { d } from "../../../scripts/lib/domain.mjs"\nexport const bad = d\n',
        },
        rule: "adapter-purity",
        edge: "adapter-purity: src/adapters/activation/bad-script.ts → scripts/lib/domain.mjs",
      },
      {
        name: "adapter-cli",
        override: {
          "src/cli/errors.ts": "export const cli = 1\n",
          "src/adapters/activation/bad-cli.ts":
            'import { cli } from "../../cli/errors.ts"\nexport const bad = cli\n',
        },
        rule: "adapter-purity",
        edge: "adapter-purity: src/adapters/activation/bad-cli.ts → src/cli/errors.ts",
      },
      {
        name: "adapter-skill",
        override: {
          "skills/example/scripts/helper.mjs": "export const helper = 1\n",
          "src/adapters/activation/bad-skill.ts":
            'import { helper } from "../../../skills/example/scripts/helper.mjs"\nexport const bad = helper\n',
        },
        rule: "adapter-purity",
        edge:
          "adapter-purity: src/adapters/activation/bad-skill.ts → skills/example/scripts/helper.mjs",
        rules: ["adapter-purity", "repo-runtime-no-skills"],
      },
      {
        name: "adapter-eval-lab",
        override: {
          "scripts/lib/evals/lab.mjs": "export const lab = 1\n",
          "src/adapters/activation/bad-lab.ts":
            'import { lab } from "../../../scripts/lib/evals/lab.mjs"\nexport const bad = lab\n',
        },
        rule: "adapter-purity",
        edge:
          "adapter-purity: src/adapters/activation/bad-lab.ts → scripts/lib/evals/lab.mjs",
      },
      {
        name: "adapter-network",
        override: {
          "src/adapters/activation/bad-net.ts":
            'import { request } from "node:http"\nexport const bad = request\n',
        },
        rule: "adapter-purity",
        edge: "adapter-purity: src/adapters/activation/bad-net.ts → http",
      },
      {
        name: "capability-adapter",
        override: {
          "src/adapters/activation/shared.ts": "export const shared = 1\n",
          "src/capabilities/profiles/activation/bad-adapter.ts":
            'import { shared } from "../../../adapters/activation/shared.ts"\nexport const bad = shared\n',
        },
        rule: "capability-purity",
        edge:
          "capability-purity: src/capabilities/profiles/activation/bad-adapter.ts → src/adapters/activation/shared.ts",
      },
    ]
    for (const entry of cases) {
      const dir = writeCase(entry.name, entry.override)
      const result = runBoundary(dir)
      const output = `${result.stdout ?? ""}${result.stderr ?? ""}`
      assert.notEqual(result.status, 0, `${entry.name} must fail boundary gate: ${output}`)
      assert.ok(output.includes(entry.edge), `${entry.name} must report ${entry.edge}: ${output}`)
      for (const rule of entry.rules ?? [entry.rule]) {
        assert.match(output, new RegExp(`\\berror ${rule}:`), `${entry.name}: ${output}`)
      }
      assert.doesNotMatch(output, /→\s+\.{1,2}\//, `${entry.name} must report resolved targets`)
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
    assert.equal(existsSync(root), false, "temp boundary fixture must be cleaned up")
  }
})
