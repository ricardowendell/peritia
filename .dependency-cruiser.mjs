// .dependency-cruiser.mjs — executable architecture boundaries.
//
// Normative sources: ADR-0008 (narrow pure kernel), docs/architecture.md
// ("Domain-oriented boundaries and the narrow pure kernel", "Fitness
// invariants") and docs/evals/architecture-core.md (baseline inventory).
//
// Every rule is a strict `error` (no warning downgrade). Existing debt edges
// are named per-edge exceptions below, each with a removal note; the boundary
// gate keeps them visible instead of allowing new edges.

const KERNEL_ALLOWED_BUILTINS = ["^crypto$", "^node:crypto$"]

const KERNEL_FORBIDDEN_EFFECTS =
  "^(node:)?(fs|fs/promises|child_process|worker_threads|cluster|dgram|net|tls|http|http2|https|dns|os|process|readline|repl|vm|v8|inspector|async_hooks|diagnostics_channel|perf_hooks|timers|timers/promises|module|wasi|sqlite|test|assert)(/|$)"

// The single existing reverse import (repository runtime -> skill helper).
// Removal note: delete after the implementation-receipt/evidence-contract
// migration gives the receipt a repository-owned pure evaluator.
const REVERSE_SKILL_IMPORT_SOURCE = "^scripts/lib/implementation-receipt\\.mjs$"
const REVERSE_SKILL_IMPORT_TARGET =
  "^skills/bootstrap-project-harness/scripts/bootstrap-operational\\.mjs$"

export default {
  forbidden: [
    {
      name: "kernel-purity",
      comment:
        "ADR-0008: src/kernel/ is deterministic and effect-free; no filesystem, process, git, network, OS, clock, randomness or model access.",
      severity: "error",
      from: { path: "^src/kernel/" },
      to: { path: KERNEL_FORBIDDEN_EFFECTS },
    },
    {
      name: "kernel-inward-only",
      comment:
        "ADR-0008 / docs/architecture.md: kernel imports only kernel-internal modules and the allowed deterministic built-ins; never capabilities, adapters, CLI, eval lab, scripts, bin or skills.",
      severity: "error",
      from: { path: "^src/kernel/" },
      to: {
        pathNot: ["^src/kernel/", ...KERNEL_ALLOWED_BUILTINS],
      },
    },
    {
      name: "capability-purity",
      comment:
        "SPEC-0198 / ADR-0008: src/capabilities/ is deterministic and effect-free; it imports only typed capability modules, the pure kernel and the allowed deterministic built-in (crypto). Never adapters, CLI, eval lab, scripts, bin, skills, ambient runtime modules, effects or package dependencies.",
      severity: "error",
      from: { path: "^src/capabilities/" },
      to: {
        pathNot: [
          "^src/capabilities/",
          "^src/kernel/",
          "^crypto$",
          "^node:crypto$",
        ],
      },
    },
    {
      name: "adapter-purity",
      comment:
        "SPEC-0199 / ADR-0008: src/adapters/ effect adapters import only adapters, pure capabilities, the narrow kernel and their explicit allowed Node built-ins (crypto, fs, os, path, url). Never CLI, eval lab, scripts, bin, skills, package dependencies, child processes or network modules; pure capabilities cannot import adapters (capability-purity). SPEC-0202 narrows this rule only for src/adapters/evidence/git-observation.ts, which is governed by the least-privilege evidence-git-observation-effects rule below.",
      severity: "error",
      from: {
        path: "^src/adapters/",
        pathNot: "^src/adapters/evidence/git-observation\\.ts$",
      },
      to: {
        pathNot: [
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
        ],
      },
    },
    {
      name: "evidence-git-observation-effects",
      comment:
        "SPEC-0202 / ADR-0008: least-privilege effect boundary for src/adapters/evidence/git-observation.ts only. It may import adapters, pure capabilities, the narrow kernel and the explicit bounded Node built-ins (child_process for fixed-argument Git/check observation, crypto, fs, os, path, url). Never CLI, eval lab, scripts, bin, skills, package dependencies or network modules.",
      severity: "error",
      from: { path: "^src/adapters/evidence/git-observation\\.ts$" },
      to: {
        pathNot: [
          "^src/adapters/",
          "^src/capabilities/",
          "^src/kernel/",
          "^child_process$",
          "^node:child_process$",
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
        ],
      },
    },
    {
      name: "cli-library-confinement",
      comment:
        "ADR-0011: the one approved runtime CLI dependency (commander) may be imported only from src/cli/**; kernel, capabilities, adapters, scripts, bin and skills may not import it.",
      severity: "error",
      from: { pathNot: "^src/cli/" },
      to: { path: "^node_modules/commander(/|$)" },
    },
    {
      name: "no-circular",
      comment:
        "docs/architecture.md fitness invariant: the production dependency graph has no cycles.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "domain-no-eval-lab",
      comment:
        "ADR-0008 / docs/architecture.md: non-lab scripts/lib modules do not depend on the evaluation lab (scripts/lib/evals/). SPEC-0156 removed the five speccheck exceptions; the remaining two debt modules are enumerated per-edge below and no new module or extra lab edge is allowed.",
      severity: "error",
      from: {
        path: "^scripts/lib/",
        pathNot: [
          "^scripts/lib/evals/",
          // Remaining debt exceptions (one module block per edge below).
          "^scripts/lib/eval-economics\\.mjs$",
          "^scripts/lib/review-enforcement-e3\\.mjs$",
        ],
      },
      to: { path: "^scripts/lib/evals/" },
    },

    // --- Baseline debt exceptions: domain -> eval lab (3 edges remain) -----
    {
      name: "debt-eval-economics-lab",
      comment:
        "Baseline debt edges #1 and #2 (formerly #6 and #7): eval-economics -> evals/cache.mjs and evals/runcheck.mjs. Removal note: remove when the shared evidence vocabulary/canonical digest slice lands and these helpers move behind kernel/evidence.",
      severity: "error",
      from: { path: "^scripts/lib/eval-economics\\.mjs$" },
      to: {
        path: "^scripts/lib/evals/",
        pathNot: [
          "^scripts/lib/evals/cache\\.mjs$",
          "^scripts/lib/evals/runcheck\\.mjs$",
        ],
      },
    },
    {
      name: "debt-review-enforcement-e3-verdict",
      comment:
        "Baseline debt edge #3 (formerly #8): review-enforcement-e3 -> evals/verdict.mjs (stance). Removal note: remove when the review-enforcement verdict vocabulary moves out of the eval lab.",
      severity: "error",
      from: { path: "^scripts/lib/review-enforcement-e3\\.mjs$" },
      to: {
        path: "^scripts/lib/evals/",
        pathNot: "^scripts/lib/evals/verdict\\.mjs$",
      },
    },

    // --- Skill boundaries and the reverse-import exception (1 edge) --------
    {
      name: "skill-scripts-self-contained",
      comment:
        "ADR-0008 / docs/architecture.md: portable skill scripts import only skill-local modules and Node built-ins; never repository-only paths.",
      severity: "error",
      from: { path: "^skills/[^/]+/scripts/" },
      to: {
        pathNot: "^skills/",
        dependencyTypesNot: ["core"],
      },
    },
    {
      name: "repo-runtime-no-skills",
      comment:
        "ADR-0008 / docs/architecture.md: repository runtime modules do not import skill-local paths. The single baseline debt edge is the implementation-receipt exception below.",
      severity: "error",
      from: {
        path: "^(src|scripts|bin)/",
        pathNot: REVERSE_SKILL_IMPORT_SOURCE,
      },
      to: { path: "^skills/" },
    },
    {
      name: "debt-implementation-receipt-bootstrap-operational",
      comment:
        "Baseline debt edge #4 (formerly #9): implementation-receipt -> skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs (evaluateTestRun). Removal note: remove after the evidence-contract slice moves the pure test-run evaluator into repository-owned code.",
      severity: "error",
      from: { path: REVERSE_SKILL_IMPORT_SOURCE },
      to: {
        path: "^skills/",
        pathNot: REVERSE_SKILL_IMPORT_TARGET,
      },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    parser: "swc",
    tsPreCompilationDeps: false,
    exclude: {
      // Single regex string (normalized as-is by dependency-cruiser) preserving
      // the canonical exclusion patterns. `node_modules(?!\/commander...)` keeps
      // every node_modules path excluded except the allowlisted commander runtime
      // closure so cli-library-confinement can see and forbid that import edge.
      path: "\\.test\\.(mjs|js|ts)$|/fixtures/|/templates/|^evals/|^docs/|^backlog/|^runs/|^\\.lane/|^\\.pdlc/|node_modules(?!\\/commander(?:\\/|$))",
    },
  },
}
