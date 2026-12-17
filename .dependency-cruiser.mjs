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
        "ADR-0008 / docs/architecture.md: non-lab scripts/lib modules do not depend on the evaluation lab (scripts/lib/evals/). The seven debt modules are enumerated per-edge below; no new module or extra lab edge is allowed.",
      severity: "error",
      from: {
        path: "^scripts/lib/",
        pathNot: [
          "^scripts/lib/evals/",
          // Debt exceptions (one module block per edge below).
          "^scripts/lib/spec-contract\\.mjs$",
          "^scripts/lib/implementation-contract\\.mjs$",
          "^scripts/lib/implementation-receipt\\.mjs$",
          "^scripts/lib/review-collector\\.mjs$",
          "^scripts/lib/domain-projection\\.mjs$",
          "^scripts/lib/eval-economics\\.mjs$",
          "^scripts/lib/review-enforcement-e3\\.mjs$",
        ],
      },
      to: { path: "^scripts/lib/evals/" },
    },

    // --- Baseline debt exceptions: domain -> eval lab (8 edges) ------------
    {
      name: "debt-speccheck-spec-contract",
      comment:
        "Baseline debt edge #1: spec-contract -> evals/speccheck.mjs (parseFrontmatter, asListForCorpus). Removal note: removed by SPEC-0156 kernel parser extraction.",
      severity: "error",
      from: { path: "^scripts/lib/spec-contract\\.mjs$" },
      to: {
        path: "^scripts/lib/evals/",
        pathNot: "^scripts/lib/evals/speccheck\\.mjs$",
      },
    },
    {
      name: "debt-speccheck-implementation-contract",
      comment:
        "Baseline debt edge #2: implementation-contract -> evals/speccheck.mjs (parseFrontmatter, asListForCorpus). Removal note: removed by SPEC-0156 kernel parser extraction.",
      severity: "error",
      from: { path: "^scripts/lib/implementation-contract\\.mjs$" },
      to: {
        path: "^scripts/lib/evals/",
        pathNot: "^scripts/lib/evals/speccheck\\.mjs$",
      },
    },
    {
      name: "debt-speccheck-implementation-receipt",
      comment:
        "Baseline debt edge #3: implementation-receipt -> evals/speccheck.mjs (parseFrontmatter). Removal note: removed by SPEC-0156 kernel parser extraction.",
      severity: "error",
      from: { path: "^scripts/lib/implementation-receipt\\.mjs$" },
      to: {
        path: "^scripts/lib/evals/",
        pathNot: "^scripts/lib/evals/speccheck\\.mjs$",
      },
    },
    {
      name: "debt-speccheck-review-collector",
      comment:
        "Baseline debt edge #4: review-collector -> evals/speccheck.mjs (parseFrontmatter, section, asListForCorpus). Removal note: removed by SPEC-0156 kernel parser extraction.",
      severity: "error",
      from: { path: "^scripts/lib/review-collector\\.mjs$" },
      to: {
        path: "^scripts/lib/evals/",
        pathNot: "^scripts/lib/evals/speccheck\\.mjs$",
      },
    },
    {
      name: "debt-speccheck-domain-projection",
      comment:
        "Baseline debt edge #5: domain-projection -> evals/speccheck.mjs (parseFrontmatter). Removal note: removed by SPEC-0156 kernel parser extraction.",
      severity: "error",
      from: { path: "^scripts/lib/domain-projection\\.mjs$" },
      to: {
        path: "^scripts/lib/evals/",
        pathNot: "^scripts/lib/evals/speccheck\\.mjs$",
      },
    },
    {
      name: "debt-eval-economics-lab",
      comment:
        "Baseline debt edges #6 and #7: eval-economics -> evals/cache.mjs and evals/runcheck.mjs. Removal note: remove when the shared evidence vocabulary/canonical digest slice lands and these helpers move behind kernel/evidence.",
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
        "Baseline debt edge #8: review-enforcement-e3 -> evals/verdict.mjs (stance). Removal note: remove when the review-enforcement verdict vocabulary moves out of the eval lab.",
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
        "Baseline debt edge #9: implementation-receipt -> skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs (evaluateTestRun). Removal note: remove after the evidence-contract slice moves the pure test-run evaluator into repository-owned code.",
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
      path: [
        "\\.test\\.(mjs|js|ts)$",
        "/fixtures/",
        "/templates/",
        "^evals/",
        "^docs/",
        "^backlog/",
        "^runs/",
        "^\\.lane/",
        "^\\.pdlc/",
        "node_modules",
      ],
    },
  },
}
