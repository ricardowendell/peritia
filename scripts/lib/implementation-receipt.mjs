// implementation-receipt.mjs — compatibility wrapper for the strict TypeScript
// implementation receipt/closeout extraction (SPEC-0201 / #121 slice C1).
//
// The pure receipt parsing, digest binding, AC/OB relevance/support,
// exception/chronology projection and rendering live in
// src/capabilities/evidence/implementation-receipt.ts. The observed test-run
// evaluator adapter stays here as the compatibility skill composition seam:
// the pure capability module receives it by injection and never imports the
// skill. Every existing export name, return/error shape, digest, advisory
// semantics and CLI behavior is preserved; the legacy reverse-skill debt edge
// remains exactly this wrapper's import below.

import { evaluateTestRun } from "../../skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs"
import { projectImplementationReceipt as projectPure } from "../../src/capabilities/evidence/implementation-receipt.ts"
import { signature as readTddSignature } from "./tdd-signature.mjs"

export {
  CRITERION_STATUSES,
  EXCEPTION_KINDS,
  OBLIGATION_DISPOSITIONS,
  PRODUCER,
  SCHEMA_VERSION,
  TEST_WAIVER_KINDS,
  renderImplementationReceipt,
} from "../../src/capabilities/evidence/implementation-receipt.ts"

export function projectImplementationReceipt({ receipt, context = {} } = {}) {
  return projectPure({ receipt, context }, { evaluateTestRun, readTddSignature })
}

export const validateImplementationReceipt = projectImplementationReceipt
