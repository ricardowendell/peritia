// decision-replay.mjs — thin compatibility re-export for the strict TypeScript
// decision replay owner (SPEC-0236 / ADR-0016).
//
// The pure implementation, type-only domain declarations, transport
// classification and disabled-by-default replay adapter live in
// src/capabilities/decisions/decision-replay.ts. This legacy path keeps every
// existing export name, runtime value and behavior for current consumers; it
// adds no logic, effects or dependency.

export {
  REPLAY_ENABLED,
  DEFAULT_MAX_PAYLOAD_BYTES,
  MAX_ATTEMPTS,
  TRANSPORT_REASONS,
  REPLAY_PROVENANCE,
  transportReason,
  answerFrom,
  replay,
} from "../../src/capabilities/decisions/decision-replay.ts"
