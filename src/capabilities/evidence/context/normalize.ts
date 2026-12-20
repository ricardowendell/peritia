// normalize.ts — caller-supplied normalization helpers for current context,
// exceptions and filters (SPEC-0208). Consumers: analyze.ts. Pure and
// effect-free; relative imports only.

import type {
  ContextCatalogInput,
  NormalizedCurrent,
  NormalizedException,
  NormalizedFilters,
} from "./contract.ts"
import { isRecord, stringOrNull } from "./primitives.ts"

// ---------------------------------------------------------------------------
// Normalization helpers for caller-supplied normalized inputs

export function normalizeCurrent(input: ContextCatalogInput): NormalizedCurrent {
  const raw = input.current
  if (!raw || typeof raw !== "object") {
    return {
      supplied: false,
      suppliedFields: [],
      subject: null,
      policyDigest: null,
      spec: null,
      trustedProducers: null,
      requiredChecks: null,
      authorizedExceptions: null,
      now: null,
      obligations: [],
      bindings: [],
      inputs: null,
    }
  }
  const current = raw as unknown as Record<string, unknown>
  const subjectRaw = isRecord(current.subject) ? current.subject : null
  const specRaw = isRecord(current.spec) ? current.spec : null
  const exceptionsRaw = Array.isArray(current.authorizedExceptions)
    ? current.authorizedExceptions
    : Array.isArray(current.authorized_exceptions)
      ? current.authorized_exceptions
      : null
  const obligationsRaw = Array.isArray(current.obligations) ? current.obligations : []
  const bindingsRaw = Array.isArray(current.bindings) ? current.bindings : []
  const inputsRaw = Array.isArray(current.inputs) ? current.inputs : null
  const suppliedFieldsRaw = Array.isArray(current.suppliedFields)
    ? current.suppliedFields
    : Array.isArray(current.supplied_fields)
      ? current.supplied_fields
      : []
  return {
    supplied: current.supplied !== false,
    suppliedFields: suppliedFieldsRaw.filter((item): item is string => typeof item === "string"),
    subject: subjectRaw
      ? {
          base: stringOrNull(subjectRaw.base),
          head: stringOrNull(subjectRaw.head),
          workingTreeDigest: stringOrNull(subjectRaw.workingTreeDigest ?? subjectRaw.working_tree_digest),
          reviewedSubjectDigest: stringOrNull(
            subjectRaw.reviewedSubjectDigest ?? subjectRaw.reviewed_subject_digest,
          ),
        }
      : null,
    policyDigest: stringOrNull(current.policyDigest ?? current.policy_digest),
    spec: specRaw
      ? {
          id: stringOrNull(specRaw.id),
          digest: stringOrNull(specRaw.digest),
          scope: Array.isArray(specRaw.scope)
            ? specRaw.scope.filter((item): item is string => typeof item === "string")
            : null,
        }
      : null,
    trustedProducers: Array.isArray(current.trustedProducers)
      ? current.trustedProducers.filter((item): item is string => typeof item === "string")
      : Array.isArray(current.trusted_producers)
        ? current.trusted_producers.filter((item): item is string => typeof item === "string")
        : null,
    requiredChecks: Array.isArray(current.requiredChecks)
      ? current.requiredChecks.filter((item): item is string => typeof item === "string")
      : Array.isArray(current.required_checks)
        ? current.required_checks.filter((item): item is string => typeof item === "string")
        : null,
    authorizedExceptions: exceptionsRaw
      ? exceptionsRaw.filter(isRecord).map(normalizeException)
      : null,
    now: stringOrNull(current.now),
    obligations: obligationsRaw.filter(isRecord).map((entry) => ({
      id: String(entry.id ?? ""),
      kind: typeof entry.kind === "string" && entry.kind.length > 0 ? entry.kind : "AC",
      statement: stringOrNull(entry.statement),
      task: stringOrNull(entry.task),
      spec: stringOrNull(entry.spec),
      source: typeof entry.source === "string" && entry.source.length > 0 ? entry.source : "caller-supplied",
    })),
    bindings: bindingsRaw.filter(isRecord).map((entry) => ({
      obligation: String(entry.obligation ?? ""),
      predicate: String(entry.predicate ?? ""),
      confirmed: typeof entry.confirmed === "boolean" ? entry.confirmed : null,
      confirmedBy: stringOrNull(entry.confirmedBy ?? entry.confirmed_by),
      scope: Array.isArray(entry.scope)
        ? entry.scope.filter((item): item is string => typeof item === "string")
        : null,
    })),
    inputs: inputsRaw
      ? inputsRaw.filter(isRecord).map((entry) => ({
          ref: String(entry.ref ?? ""),
          digest: String(entry.digest ?? ""),
        }))
      : null,
  }
}

export function normalizeException(entry: Record<string, unknown>): NormalizedException {
  const scope = Array.isArray(entry.scope)
    ? entry.scope.filter((item): item is string => typeof item === "string")
    : []
  return {
    predicate: String(entry.predicate ?? ""),
    subjectDigest: String(entry.subjectDigest ?? entry.subject_digest ?? ""),
    specDigest: String(entry.specDigest ?? entry.spec_digest ?? ""),
    scope,
    reason: String(entry.reason ?? ""),
    authorizedBy: String(entry.authorizedBy ?? entry.authorized_by ?? ""),
    expiresAt:
      typeof entry.expiresAt === "string"
        ? entry.expiresAt
        : typeof entry.expires_at === "string"
          ? entry.expires_at
          : null,
  }
}

export function normalizeFilters(input: ContextCatalogInput): NormalizedFilters {
  const raw: Record<string, unknown> =
    input.filters && typeof input.filters === "object" ? (input.filters as unknown as Record<string, unknown>) : {}
  return {
    run: stringOrNull(raw.run),
    spec: stringOrNull(raw.spec),
    task: stringOrNull(raw.task),
    obligation: stringOrNull(raw.obligation),
    predicate: stringOrNull(raw.predicate),
  }
}
