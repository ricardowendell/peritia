// check-catalog.mjs — one static, model-free check catalog and its pure rules.
//
// This module is data plus pure parsing/validation helpers: it imports nothing
// (no filesystem, process, network, clock or model access) and never executes a
// check. `scripts/check-catalog.mjs` is the effectful entry point that reads the
// repository files and feeds their text here.
//
// The catalog is the single authority for every deterministic check declared in
// package.json, `.github/workflows/skills.yml`, `.githooks/pre-commit` and the
// `lint`/`selftest` gates in `docs/pipeline.md`, plus `typecheck`,
// `check:catalog` and the NUL-safe changed-spec helper. Paid/behavioural evals
// are deliberately outside it (`LOCAL_ONLY`).

export const PROFILES = {
  fast: {
    id: "fast",
    description:
      "Local quick repository checks that need no eval store: skill validation, boundaries, sensor parity, typecheck and catalog parity.",
  },
  full: {
    id: "full",
    description:
      "Local complete deterministic gate: pipeline lint/selftest commands plus typecheck, catalog parity, changed-spec enforcement and local evidence checks.",
  },
  ci: {
    id: "ci",
    description:
      "GitHub Actions parallel Linux static/tests/release jobs on ubuntu-24.04 / Node 24 behind the required validate aggregate: deterministic checks only, PR-only changed-spec validation, no local eval store.",
  },
  hook: {
    id: "hook",
    description:
      "Pre-commit subset in .githooks/pre-commit: dependency-free checks plus the boundary gate and local check-evidence; no typecheck/catalog/changed-spec yet.",
  },
}

export const EFFECT_CLASSES = ["read-only", "local-evidence-read", "temp-fixture-write"]

export const TOOL_PREREQUISITES = {
  node: ">=24",
  dependencies: {
    commander: "15.1.0",
  },
  runtimeDependency: {
    name: "commander",
    version: "15.1.0",
    license: "MIT",
    engines: ">=22.12.0",
    archivePolicy:
      "self-contained allowlisted closure (package.json, index.js, lib/*.js, LICENSE) with pinned integrity/license/provenance metadata; offline smoke with no npm/network",
  },
  devDependencies: {
    "@stryker-mutator/core": "10.2.0",
    "@swc/core": "1.16.31",
    "@types/node": "24.19.5",
    "dependency-cruiser": "18.9.1",
    "fast-check": "5.0.1",
    oxlint: "1.98.0",
    "oxlint-tsgolint": "7.1.2000",
    typescript: "7.0.2",
  },
  devOnlyTooling: {
    "@stryker-mutator/core": {
      name: "@stryker-mutator/core",
      version: "10.2.0",
      license: "Apache-2.0",
      engines: ">=22.0.0",
      resolved: "https://registry.npmjs.org/@stryker-mutator/core/-/core-10.2.0.tgz",
      integrity:
        "sha512-FvvSY6v7E8fDAJVpKy1AToK/gDP7NHV1hihkNoBhpbg9+mXfx/dgMz7jXo9CUQCk2Kc5cm4CKR4MpXCGJPvMXA==",
      provenance:
        "registry dist.attestations SLSA provenance v1 observed; registry signatures observed; not independently verified with a signing tool",
      closure: {
        addedLockEntries: 187,
        uniquePackageNames: 161,
        uniqueNameVersions: 166,
        nestedLockEntries: 28,
        allDevOnly: true,
        licenses: {
          MIT: 158,
          "Apache-2.0": 14,
          "CC-BY-4.0": 1,
          ISC: 9,
          "BSD-3-Clause": 3,
          "BlueOak-1.0.0": 1,
          "0BSD": 1,
        },
        nestedCommander: "14.0.3 (dev-only under @stryker-mutator/core; root runtime commander remains 15.1.0)",
      },
      archivePolicy:
        "dev-only evaluation-only mutation pilot; excluded from runtime dependencies, release archive, runtime-only checkout and clean-consumer smoke; no scanner/SBOM/advisory-clean/PKI claim",
      adr: "docs/decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md",
      evaluationOnly:
        "evaluation-only pilot in SPEC-0206; no automatic adoption, no mandatory gate, no mutation-score threshold and no runtime/archive inclusion",
    },
    "fast-check": {
      name: "fast-check",
      version: "5.0.1",
      license: "MIT",
      engines: ">=22.12.0",
      dependencies: {
        "pure-rand": "8.4.2",
      },
      closure: ["fast-check@5.0.1", "pure-rand@8.4.2"],
      resolved: "https://registry.npmjs.org/fast-check/-/fast-check-5.0.1.tgz",
      integrity:
        "sha512-QhqzI5HwDBlYie0+RelgFvb/M8vadSaq23nAGsVU8KDYrVAog+2xMJ7OOLLhQEsCR4hjQ+UMSNMXaBBnKjZ7fA==",
      pureRand: {
        name: "pure-rand",
        version: "8.4.2",
        license: "MIT",
        resolved: "https://registry.npmjs.org/pure-rand/-/pure-rand-8.4.2.tgz",
        integrity:
          "sha512-vvuOGgcuPJAirlHvuQw1TrOiw7ptaIXXmIbNuiNOY6lNGJJH49PQ1Kj4nd783nPdQhQdicgOjVI2yI/9BD6/Ng==",
      },
      archivePolicy:
        "dev-only property testing; excluded from runtime dependencies, release archive, runtime-only checkout and clean-consumer smoke; no scanner/SBOM/advisory-clean/PKI claim",
      adr: "docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md",
      evaluationOnly:
        "Stryker is evaluation-only in SPEC-0206 with no automatic adoption, no mandatory gate and no runtime/archive inclusion",
    },
    oxlint: {
      name: "oxlint",
      version: "1.98.0",
      license: "MIT",
      engines: "^20.19.0 || >=22.12.0",
      resolved: "https://registry.npmjs.org/oxlint/-/oxlint-1.98.0.tgz",
      integrity:
        "sha512-k/3NgYWuZy5u6bTZ0vM5Wp3lFF31iu5fiUZ5VCLE6YtwOigHNg9+KNZpVTVpV5uhwloUAcwrbB5D+xpYmJ+aiQ==",
      provenance:
        "registry dist.attestations SLSA provenance v1 observed; registry signatures observed; not independently verified with a signing tool",
      closure: {
        addedLockEntries: 27,
        uniquePackageNames: 27,
        uniqueNameVersions: 27,
        nestedLockEntries: 0,
        allDevOnly: true,
        licenses: { MIT: 27 },
        nativeBindings:
          "optional platform bindings locked for declared platforms; @oxlint/binding-darwin-arm64@1.98.0 and @oxlint-tsgolint/darwin-arm64@7.1.2000 installed on this host; joint closure with oxlint-tsgolint@7.1.2000",
        rootRuntime: "root runtime commander@15.1.0 unchanged",
      },
      archivePolicy:
        "dev-only lint-only tooling; excluded from runtime dependencies, release archive, runtime-only checkout and clean-consumer smoke; no formatter, auto-fix or npx/network fallback; no scanner/SBOM/advisory-clean/PKI claim",
      adr: "docs/decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md",
      lintOnly:
        "type-aware lint-only rules (explicit any, non-null assertion, unsafe type assertion, ban-ts-comment) with explicit fingerprinted baseline scripts/lib/fixtures/oxlint-baseline.json; no formatter or --fix/--write",
    },
    "oxlint-tsgolint": {
      name: "oxlint-tsgolint",
      version: "7.1.2000",
      license: "MIT",
      engines: "not declared",
      resolved: "https://registry.npmjs.org/oxlint-tsgolint/-/oxlint-tsgolint-7.1.2000.tgz",
      integrity:
        "sha512-68l34ESlIXFn0JtCinOxbQbGQLBUW26FNXMzyNFjNdpRdHcKGuWF9hbalDC5qaZyc9X1O4Uo3pIQj76GUJIHaA==",
      provenance:
        "registry dist.attestations SLSA provenance v1 observed; registry signatures observed; not independently verified with a signing tool",
      closure: {
        addedLockEntries: 27,
        uniquePackageNames: 27,
        uniqueNameVersions: 27,
        nestedLockEntries: 0,
        allDevOnly: true,
        licenses: { MIT: 27 },
        nativeBindings:
          "optional platform bindings locked for declared platforms; @oxlint-tsgolint/darwin-arm64@7.1.2000 and @oxlint/binding-darwin-arm64@1.98.0 installed on this host; joint closure with oxlint@1.98.0",
        rootRuntime: "root runtime commander@15.1.0 unchanged",
      },
      archivePolicy:
        "dev-only optional type-aware engine; excluded from runtime dependencies, release archive, runtime-only checkout and clean-consumer smoke; no formatter, auto-fix or npx/network fallback; no scanner/SBOM/advisory-clean/PKI claim",
      adr: "docs/decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md",
      lintOnly:
        "exact-pinned optional native engine for oxlint --type-aware lint-only rules; requires explicit checked-in baseline and performs no writes/fixes",
    },
  },
}

export const CHECKS = [
  {
    id: "validate-skills",
    title: "Skill frontmatter, description budget and cross-tree drift",
    description:
      "Validates every SKILL.md in --root: frontmatter, id shape, description budget, YAML quoting, consent clauses, broken symlinks and drift.",
    modality: "model-free",
    argv: ["node", "scripts/validate-skills.mjs", "--root", "skills"],
    profiles: ["fast", "full", "ci", "hook"],
    classification: "required",
    prerequisites: ["node>=24", "git checkout root"],
    effect: "read-only",
    timeoutSeconds: 60,
    exitCodes: { 0: "clean or warnings only", 1: "validator errors or unreadable root" },
    output: "Scanned N SKILL.md across M roots; errors/warnings; All clear on a clean tree",
    skipRules: [],
    owner: "skills-validator",
    files: ["scripts/validate-skills.mjs"],
    intentionalDifferences: ["identical argv in package lint, CI, pre-commit hook and pipeline lint"],
  },
  {
    id: "boundaries",
    title: "Architecture dependency-cruiser boundary gate",
    description:
      "Enforces the executable architecture rules in .dependency-cruiser.mjs over src, scripts, bin and skills/*/scripts, including CLI-only commander confinement.",
    modality: "model-free",
    argv: ["depcruise", "--config", ".dependency-cruiser.mjs", "src", "scripts", "bin", "skills/*/scripts"],
    profiles: ["fast", "full", "ci", "hook"],
    classification: "required",
    prerequisites: [
      "node_modules installed via npm ci (pinned dependency-cruiser, @swc/core and runtime commander)",
    ],
    effect: "read-only",
    timeoutSeconds: 120,
    exitCodes: { 0: "no dependency violations", 1: "boundary violations" },
    output: "dependency-cruiser summary or violation list",
    skipRules: [],
    owner: "architecture",
    files: [".dependency-cruiser.mjs"],
    intentionalDifferences: [
      "package and CI run npm run boundaries; hook and pipeline lint run npm run --silent boundaries",
    ],
  },
  {
    id: "eval-check",
    title: "Eval corpus parse, validate and fixture staging",
    description:
      "Parses every case, validates assertions and stages each fixture in a temporary scratch directory; never calls a model.",
    modality: "model-free",
    argv: ["node", "scripts/eval.mjs", "check", "--root", "skills"],
    profiles: ["full", "ci", "hook"],
    classification: "required",
    prerequisites: ["node>=24", "writable temporary directory for staged fixtures"],
    effect: "temp-fixture-write",
    timeoutSeconds: 120,
    exitCodes: { 0: "no findings", 1: "case or fixture findings", 2: "usage error" },
    output: "Parsed N case(s): R runnable, M manual; S fixture(s) staged; findings on errors",
    skipRules: [],
    owner: "eval-harness",
    files: ["scripts/eval.mjs"],
    intentionalDifferences: ["hook redirects stdout to /dev/null; selftest and CI keep output"],
  },
  {
    id: "eval-harness-tests",
    title: "Eval harness node:test suite",
    description:
      "Runs the eval runner/parser/assertion unit tests with node:test; CI adds reported (not enforced) coverage.",
    modality: "model-free",
    argv: ["node", "--test", "scripts/lib/evals/*.test.mjs"],
    profileArgv: {
      ci: ["node", "--test", "--experimental-test-coverage", "scripts/lib/evals/*.test.mjs"],
    },
    profiles: ["full", "ci", "hook"],
    classification: "required",
    prerequisites: ["node>=24", "writable temporary directory for test fixtures"],
    effect: "temp-fixture-write",
    timeoutSeconds: 300,
    exitCodes: { 0: "all tests pass", 1: "test failures", 2: "usage/input error" },
    output: "node:test summary; CI also prints coverage (no numeric floor)",
    skipRules: [],
    owner: "eval-harness",
    files: ["scripts/lib/evals/*.test.mjs"],
    testGlobs: ["scripts/lib/evals/*.test.mjs"],
    intentionalDifferences: ["ci profile adds --experimental-test-coverage; coverage is reported, not a gate"],
  },
  {
    id: "lib-tests",
    title: "Repository library node:test suite",
    description:
      "Runs scripts/lib/*.test.mjs, including property-baseline/property-invariants/property-storage/targeted-mutation, contract, CLI pilot/CLI, archive/consumer-smoke, check-catalog and test-integrity tests; temporary fixtures only.",
    modality: "model-free",
    argv: ["node", "--test", "scripts/lib/*.test.mjs"],
    profiles: ["full", "ci", "hook"],
    classification: "required",
    prerequisites: ["node>=24", "writable temporary directory for test fixtures"],
    effect: "temp-fixture-write",
    timeoutSeconds: 300,
    exitCodes: { 0: "all tests pass", 1: "test failures", 2: "usage/input error" },
    output: "node:test summary",
    skipRules: [],
    owner: "repository-libraries",
    files: ["scripts/lib/*.test.mjs"],
    testGlobs: ["scripts/lib/*.test.mjs"],
    intentionalDifferences: ["includes check-catalog.test.mjs; hook redirects stdout to /dev/null"],
  },
  {
    id: "bootstrap-tests",
    title: "Bootstrap harness skill script tests",
    description:
      "Runs skills/bootstrap-project-harness/scripts/*.test.mjs against temporary fixture repositories.",
    modality: "model-free",
    argv: ["node", "--test", "skills/bootstrap-project-harness/scripts/*.test.mjs"],
    profiles: ["full", "ci", "hook"],
    classification: "required",
    prerequisites: ["node>=24", "writable temporary directory for fixture repos"],
    effect: "temp-fixture-write",
    timeoutSeconds: 180,
    exitCodes: { 0: "all tests pass", 1: "test failures", 2: "usage/input error" },
    output: "node:test summary",
    skipRules: [],
    owner: "bootstrap-project-harness",
    files: ["skills/bootstrap-project-harness/scripts/*.test.mjs"],
    testGlobs: ["skills/bootstrap-project-harness/scripts/*.test.mjs"],
    intentionalDifferences: ["hook redirects stdout to /dev/null"],
  },
  {
    id: "staleness-tests",
    title: "Check-staleness scanner node:test suite",
    description:
      "Runs the previously unwired tracked top-level scripts/check-staleness.test.mjs suite against temporary checkout/store fixtures; wired into selftest, hook, CI and catalog.",
    modality: "model-free",
    argv: ["node", "--test", "scripts/check-staleness.test.mjs"],
    profiles: ["full", "ci", "hook"],
    classification: "required",
    prerequisites: ["node>=24", "writable temporary directory for checkout/store fixtures"],
    effect: "temp-fixture-write",
    timeoutSeconds: 180,
    exitCodes: { 0: "all tests pass", 1: "test failures", 2: "usage/input error" },
    output: "node:test summary",
    skipRules: [],
    owner: "repository-libraries",
    files: ["scripts/check-staleness.test.mjs"],
    testGlobs: ["scripts/check-staleness.test.mjs"],
    intentionalDifferences: ["hook redirects stdout to /dev/null"],
  },
  {
    id: "rust-luminary-tests",
    title: "Rust luminary scan skill script tests",
    description:
      "Runs the previously unwired skills/rust-luminary/scripts/scan.test.mjs suite against temporary source fixtures; wired into selftest, hook, CI and catalog.",
    modality: "model-free",
    argv: ["node", "--test", "skills/rust-luminary/scripts/scan.test.mjs"],
    profiles: ["full", "ci", "hook"],
    classification: "required",
    prerequisites: ["node>=24", "writable temporary directory for scan fixtures"],
    effect: "temp-fixture-write",
    timeoutSeconds: 300,
    exitCodes: { 0: "all tests pass", 1: "test failures", 2: "usage/input error" },
    output: "node:test summary",
    skipRules: [],
    owner: "rust-luminary",
    files: ["skills/rust-luminary/scripts/scan.test.mjs"],
    testGlobs: ["skills/rust-luminary/scripts/scan.test.mjs"],
    intentionalDifferences: ["hook redirects stdout to /dev/null"],
  },
  {
    id: "typed-tests",
    title: "Recursive typed src/**/*.test.ts node:test suite",
    description:
      "Runs strict Node 24 native .test.ts modules discovered recursively under src/ by the shell-safe quoted src/**/*.test.ts glob; no build step or new runner.",
    modality: "model-free",
    argv: ["node", "--test", "src/**/*.test.ts"],
    profiles: ["full", "ci", "hook"],
    classification: "required",
    prerequisites: ["node>=24", "writable temporary directory for typed test fixtures"],
    effect: "temp-fixture-write",
    timeoutSeconds: 180,
    exitCodes: { 0: "all tests pass", 1: "test failures", 2: "usage/input error" },
    output: "node:test summary",
    skipRules: [],
    owner: "typescript-core",
    files: ["src/**/*.test.ts"],
    testGlobs: ["src/**/*.test.ts"],
    intentionalDifferences: [
      "quoted glob is shell-safe and expanded recursively by Node's test runner; hook redirects stdout to /dev/null",
    ],
  },
  {
    id: "check-sensor-parity",
    title: "JS and Python docs-check sensor parity",
    description:
      "Runs the JS and Python docs-check sensors over every parity fixture and requires byte-identical exit/stdout/stderr.",
    modality: "model-free",
    argv: ["node", "scripts/check-sensor-parity.mjs"],
    profiles: ["fast", "full", "ci", "hook"],
    classification: "required",
    prerequisites: [
      "node>=24",
      "python3 interpreter (or PDLC_PYTHON; missing Python fails closed unless PDLC_ALLOW_MISSING_PYTHON=1)",
    ],
    effect: "read-only",
    timeoutSeconds: 60,
    exitCodes: { 0: "all fixtures in parity", 1: "parity mismatch or missing Python interpreter" },
    output: "python interpreter line, ok per fixture, N/N fixtures in parity",
    skipRules: [
      {
        when: "PDLC_ALLOW_MISSING_PYTHON=1 and no Python interpreter is available",
        reason: "explicit local opt-out prints skip; CI and catalog do not set it",
      },
    ],
    owner: "docs-check-sensors",
    files: ["scripts/check-sensor-parity.mjs"],
    intentionalDifferences: ["hook redirects stdout to /dev/null"],
  },
  {
    id: "check-evidence",
    title: "Published evidence citations against the local eval store",
    description:
      "Scans coverage/discriminating/matrix evidence documents for cited run directories and compares them with the local store.",
    modality: "model-free",
    argv: ["node", "scripts/check-evidence.mjs"],
    profiles: ["full", "hook"],
    classification: "required",
    prerequisites: [
      "node>=24",
      "local eval store ~/.local/share/opencode/evals/runs (read-only; missing store warns locally)",
    ],
    effect: "local-evidence-read",
    timeoutSeconds: 120,
    exitCodes: {
      0: "no errors (missing local store warns)",
      1: "citation errors or warning under --strict",
      2: "documents unreadable",
    },
    output: "N documents, E errors, W warnings; store path",
    skipRules: [
      {
        when: "ci profile",
        reason: "CI has no local eval store; check-evidence is local-only (full and hook)",
      },
    ],
    owner: "evidence",
    files: ["scripts/check-evidence.mjs"],
    intentionalDifferences: ["local-only: never wired into CI; missing store is a local warning, not a CI pass"],
  },
  {
    id: "typecheck",
    title: "TypeScript strict typecheck",
    description: "Runs tsc --noEmit over tsconfig.json with the pinned TypeScript toolchain (including strict src/cli modules).",
    modality: "model-free",
    argv: ["tsc", "--noEmit"],
    profiles: ["fast", "full", "ci"],
    classification: "required",
    prerequisites: ["node_modules installed via npm ci (pinned typescript, @types/node and runtime commander typings)"],
    effect: "read-only",
    timeoutSeconds: 120,
    exitCodes: { 0: "no type errors", 1: "type errors", 2: "usage or config error" },
    output: "TypeScript diagnostics; empty stdout/stderr and exit 0 on a clean tree",
    skipRules: [],
    owner: "typescript-core",
    files: ["tsconfig.json"],
    intentionalDifferences: [
      "preserved package typecheck and now mandatory in CI; not run by the pre-commit hook or pipeline selftest yet",
    ],
  },
  {
    id: "code-lint",
    title: "Type-aware lint-only Oxlint baseline gate",
    description:
      "Runs the exact-pinned local Oxlint type-aware closure with .oxlintrc.json over src/**/*.ts and compares source-fingerprinted diagnostics to the explicit checked-in baseline; fails closed on new, stale, malformed, config/tool or missing-local-tool errors with no formatter, auto-fix or npx/network fallback.",
    modality: "model-free",
    argv: ["node", "scripts/check-code-lint.mjs"],
    profiles: ["fast", "full", "ci"],
    classification: "required",
    prerequisites: [
      "node>=24",
      "node_modules installed via npm ci (exact-pinned oxlint@1.98.0 and oxlint-tsgolint@7.1.2000 with locked platform closure)",
      "checked-in .oxlintrc.json and scripts/lib/fixtures/oxlint-baseline.json",
    ],
    effect: "read-only",
    timeoutSeconds: 120,
    exitCodes: {
      0: "current findings match the explicit baseline exactly",
      1: "new/unmatched finding or stale/missing baseline entry",
      2: "usage, config, baseline, missing local tool or Oxlint execution error",
    },
    output:
      "ok code lint — N findings across M files match N explicit baseline entries; 0 new, 0 stale | deterministic new/stale findings",
    skipRules: [],
    owner: "static-analysis",
    files: [
      ".oxlintrc.json",
      "scripts/check-code-lint.mjs",
      "scripts/lib/fixtures/oxlint-baseline.json",
      "scripts/lib/code-lint.test.mjs",
    ],
    intentionalDifferences: [
      "fast/full/ci required and mandatory in CI as npm run lint:code; not in the pre-commit hook or pipeline selftest yet",
    ],
  },
  {
    id: "dependency-baseline",
    title: "Offline dependency and lockfile policy baseline",
    description:
      "Validates package.json/package-lock.json offline and fail-closed: exact root runtime/dev pins, lockfileVersion 3 and root name/version/dependency parity, HTTPS registry resolved URLs with sha512 integrity and non-empty permissive licenses, the exact commander@15.1.0 runtime allowlist closure (non-dev) from scripts/lib/release-archive.mjs, dev-only dev closure, and an explicit hasInstallScript allowlist (@swc/core); no network, scanner, SBOM or clean-bill claim.",
    modality: "model-free",
    argv: ["node", "scripts/check-dependency-baseline.mjs"],
    profiles: ["fast", "full", "ci"],
    classification: "required",
    prerequisites: [
      "node>=24",
      "git checkout root with package.json and package-lock.json",
      "runtime allowlist metadata from scripts/lib/release-archive.mjs",
    ],
    effect: "read-only",
    timeoutSeconds: 60,
    exitCodes: {
      0: "dependency and lockfile policy invariants hold",
      1: "dependency or lockfile policy violation",
      2: "usage, unreadable or unparseable input",
    },
    output:
      "ok dependency baseline — package/version; lockfileVersion; runtime/dev/non-root counts; install-script entries; 0 errors | deterministic error findings",
    skipRules: [],
    owner: "supply-chain",
    files: [
      "scripts/check-dependency-baseline.mjs",
      "scripts/lib/release-archive.mjs",
      "scripts/lib/dependency-baseline.test.mjs",
    ],
    intentionalDifferences: [
      "fast/full/ci required and mandatory in the Linux static CI job as npm run security:deps; not in the pre-commit hook or pipeline selftest yet",
    ],
  },
  {
    id: "check-catalog",
    title: "Catalog integrity and repository parity validation",
    description:
      "Validates this catalog and its parity with package scripts, CI workflow, pre-commit hook and pipeline lint/selftest without executing checks.",
    modality: "model-free",
    argv: ["node", "scripts/check-catalog.mjs"],
    profiles: ["fast", "full", "ci"],
    classification: "required",
    prerequisites: ["node>=24", "git checkout root"],
    effect: "read-only",
    timeoutSeconds: 60,
    exitCodes: { 0: "catalog valid and in parity", 1: "integrity or parity violation", 2: "usage/read/parse error" },
    output: "ok check catalog summary or deterministic error findings",
    skipRules: [],
    owner: "pipeline",
    files: ["scripts/check-catalog.mjs", "scripts/lib/check-catalog.mjs"],
    intentionalDifferences: [
      "exposed as package check:catalog and mandatory in CI; not in the pre-commit hook or pipeline selftest yet",
    ],
  },
  {
    id: "docs-check",
    title: "Canonical docs links, diagram registry and SVG/Mermaid assurance",
    description:
      "Checks canonical docs for internal relative links/anchors/images (code fences ignored, external advisory), diagram registry metadata/reference drift, SVG well-formedness/accessibility/security and Mermaid structural conventions; never renders, executes snippets, fetches the network or writes.",
    modality: "model-free",
    argv: ["node", "scripts/check-docs-assurance.mjs"],
    profiles: ["fast", "full", "ci"],
    classification: "required",
    prerequisites: [
      "node>=24",
      "git checkout root",
      "readable canonical docs, diagram registry and registered SVG/Mermaid sources",
    ],
    effect: "read-only",
    timeoutSeconds: 60,
    exitCodes: {
      0: "no document/diagram/security/link/anchor/drift findings",
      1: "at least one finding",
      2: "usage error or unreadable/unparseable input",
    },
    output:
      "ok docs assurance — N documents, M SVG diagrams, K Mermaid blocks, E external links advisory (not fetched); findings on errors",
    skipRules: [],
    owner: "documentation",
    files: [
      "scripts/check-docs-assurance.mjs",
      "scripts/lib/docs-assurance.mjs",
      "scripts/lib/docs-assurance.test.mjs",
    ],
    intentionalDifferences: [
      "exposed as package docs:check and mandatory in the CI validate job; not in the pre-commit hook or pipeline selftest yet",
    ],
  },
  {
    id: "spec-check",
    title: "Spec contract check",
    description:
      "Checks a spec's files: against the base diff, task: against backlog tasks, dependency symmetry and ready/implemented body rules.",
    modality: "model-free",
    argv: ["node", "scripts/spec-check.mjs", "--spec", "{spec}", "--base", "{base}"],
    profiles: ["full", "ci"],
    via: "check-changed-specs",
    classification: "required",
    prerequisites: [
      "node>=24",
      "git repository",
      "explicit git base ref (the PR base sha in CI)",
      "docs/specs corpus and backlog task filenames",
    ],
    effect: "read-only",
    timeoutSeconds: 60,
    exitCodes: { 0: "no errors (warnings may print)", 1: "at least one error", 2: "usage/read error" },
    output: "ok <spec> — contract holds or one finding line per issue",
    skipRules: [
      {
        when: "CI push to main",
        reason: "no per-spec base; PR-only via check-changed-specs; local pre-merge run uses explicit --base",
      },
    ],
    owner: "pipeline",
    files: ["scripts/spec-check.mjs"],
    intentionalDifferences: [
      "CI runs spec-check only per changed spec on pull_request via check-changed-specs; local pre-merge uses explicit --base",
    ],
  },
  {
    id: "check-changed-specs",
    title: "NUL-safe changed-spec enforcement",
    description:
      "Requires an explicit valid --base commit, reads changed spec paths with git diff -z and invokes spec-check per exact argv.",
    modality: "model-free",
    argv: ["node", "scripts/check-changed-specs.mjs", "--base", "{base}"],
    profiles: ["full", "ci"],
    classification: "required",
    prerequisites: [
      "node>=24",
      "git repository with full history (CI checkout uses fetch-depth: 0)",
      "explicit valid --base commit",
    ],
    effect: "read-only",
    timeoutSeconds: 120,
    exitCodes: { 0: "no changed specs or all pass", 1: "at least one changed spec fails", 2: "usage, invalid base or git error" },
    output: "no changed specs against <base> or changed spec(s) ok/failed against <base>",
    skipRules: [
      {
        when: "github.event_name != 'pull_request'",
        reason: "PR-only workflow step; a push to main has no per-spec base",
      },
    ],
    owner: "pipeline",
    files: ["scripts/check-changed-specs.mjs", "scripts/spec-check.mjs"],
    intentionalDifferences: [
      "PR-only in CI; NUL-safe git diff and direct argv; fails closed on missing/empty/invalid base",
    ],
  },
  {
    id: "release-check",
    title: "Portable release archive and clean-consumer smoke",
    description:
      "Builds or verifies the deterministic Node-builtins-only release archive from the explicit runtime allowlist (including the exact commander@15.1.0 MIT runtime closure with pinned license/integrity/provenance) and runs clean-consumer smoke from the extracted archive and a fresh runtime-only checkout (exact installed runtime closure staged, no dev dependencies) with isolated HOME/project/temp, minimal PATH and no npm/network.",
    modality: "model-free",
    argv: ["node", "scripts/check-consumer-smoke.mjs"],
    profiles: ["full", "ci"],
    classification: "required",
    prerequisites: [
      "node>=24",
      "npm ci --ignore-scripts --no-audit --no-fund completed before release-check (commander runtime closure installed for archive/runtime-checkout staging)",
      "writable temporary directory for isolated archive/extraction/smoke fixtures",
    ],
    effect: "temp-fixture-write",
    timeoutSeconds: 180,
    exitCodes: {
      0: "archive verified and every clean-consumer smoke check passed",
      1: "archive manifest/checksum/security/tamper/tag/format or smoke failure",
      2: "usage error, unreadable input or temp-write error",
    },
    output:
      "ok consumer smoke — archive <package>@<version> (<formatVersion>); checks N; isolated HOME unchanged; workspace cleaned | deterministic error findings",
    skipRules: [],
    owner: "release",
    files: [
      "scripts/check-consumer-smoke.mjs",
      "scripts/lib/release-archive.mjs",
      "scripts/release-archive.mjs",
      "scripts/lib/release-archive.test.mjs",
      "scripts/lib/consumer-smoke.test.mjs",
    ],
    intentionalDifferences: [
      "full/ci only: not in the pre-commit hook or pipeline selftest yet; mandatory in the CI validate job and available as package release:check",
    ],
  },
  {
    id: "no-third-party-skills",
    title: "No redistributed third-party skills",
    description:
      "Fails when a git-tracked path under skills/ names a forbidden third-party skill, or LICENSE is missing.",
    modality: "model-free",
    argv: ["git", "ls-files", "skills"],
    profiles: ["ci"],
    classification: "required",
    prerequisites: ["git checkout", "LICENSE at the repository root", "forbidden third-party paths absent from skills/"],
    effect: "read-only",
    timeoutSeconds: 30,
    exitCodes: { 0: "no forbidden tracked skill", 1: "LICENSE missing or forbidden path tracked" },
    output: "CI error annotation when a forbidden path is tracked",
    skipRules: [],
    owner: "ci",
    files: ["LICENSE"],
    inlineWorkflow: {
      stepName: "No third-party skills redistributed",
      requiredSnippets: [
        "test -f LICENSE",
        "git ls-files skills",
        "^skills/(agent-browser|impeccable|graphify|find-skills|orchestration|skill-creator)/",
      ],
    },
    intentionalDifferences: ["implemented as a workflow inline shell guard over git ls-files; no packaged script"],
  },
]

export const REQUIRED_CHECKS = CHECKS.map((entry) => entry.id)

export const LOCAL_ONLY = [
  {
    id: "eval-run",
    title: "Single paid model run",
    modality: "paid-model",
    runs: "local-only",
    requiredInCi: false,
    argv: ["node", "scripts/eval.mjs", "run", "<skill>", "<n>"],
    reason: "Calls a model provider and costs money; explicit local action only.",
  },
  {
    id: "eval-compare",
    title: "Paid arm or run-directory comparison",
    modality: "paid-model",
    runs: "local-only",
    requiredInCi: false,
    argv: ["node", "scripts/eval.mjs", "compare", "<skill>", "<n>"],
    reason: "Calls a model provider for candidate/control/against arms; explicit local action only.",
  },
  {
    id: "eval-inspect-judge",
    title: "Paid judge over stored runs",
    modality: "paid-model",
    runs: "local-only",
    requiredInCi: false,
    argv: ["node", "scripts/eval.mjs", "inspect", "--judge", "<model>", "<run-dir>"],
    reason: "Calls a model to judge transcripts; explicit local action only.",
  },
]

export const INTENTIONAL_DIFFERENCES = [
  {
    id: "check-evidence-local-only",
    summary:
      "check-evidence reads the local eval store and runs only in full/hook locally; CI cannot run it.",
  },
  {
    id: "spec-check-pr-only",
    summary:
      "CI runs spec-check only for changed specs on pull_request via check-changed-specs in the static Linux job; a push to main has no per-spec base and local pre-merge uses --base.",
  },
  {
    id: "hook-subset",
    summary:
      "The pre-commit hook runs a documented subset (without typecheck, code-lint, dependency-baseline, catalog parity, docs assurance, changed-spec enforcement or the inline CI third-party guard) and requires set -e.",
  },
  {
    id: "legacy-aliases-preserved",
    summary:
      "package.json keeps lint, selftest, typecheck and boundaries aliases and adds only check:catalog, release:check, docs:check, lint:code and security:deps; selftest extends only with the wired standalone suites and quoted recursive typed glob.",
  },
  {
    id: "code-lint-baseline",
    summary:
      "code-lint (npm run lint:code) is a mandatory read-only type-aware lint-only baseline gate in fast/full/ci and the CI validate job; it is not wired into the pre-commit hook or pipeline selftest, keeps each pre-existing finding explicit in scripts/lib/fixtures/oxlint-baseline.json with no wildcard suppression, and adds no formatter, auto-fix or network fallback.",
  },
  {
    id: "ci-coverage-flag",
    summary:
      "CI runs eval-harness-tests with --experimental-test-coverage in the tests Linux job for a report only; selftest and hook do not.",
  },
  {
    id: "paid-evals-local-only",
    summary:
      "Behavioural/paid evals (run, compare, inspect --judge) are local-only and never catalog checks or CI gates.",
  },
  {
    id: "install-variants",
    summary:
      "CI installs with npm ci once per parallel Linux work job (static/tests/release), the hook installs only when depcruise is absent, and pipeline lint uses --silent npm ci.",
  },
]

export const PACKAGE_SCRIPTS = {
  lint: [{ entry: "validate-skills" }],
  "lint:code": [{ entry: "code-lint" }],
  selftest: [
    { entry: "eval-check" },
    { entry: "eval-harness-tests" },
    { entry: "lib-tests" },
    { entry: "bootstrap-tests" },
    { entry: "staleness-tests" },
    { entry: "rust-luminary-tests" },
    { entry: "typed-tests" },
    { entry: "check-sensor-parity" },
  ],
  typecheck: [{ entry: "typecheck" }],
  boundaries: [{ entry: "boundaries" }],
  "check:catalog": [{ entry: "check-catalog" }],
  "docs:check": [{ entry: "docs-check" }],
  "release:check": [{ entry: "release-check" }],
  "security:deps": [{ entry: "dependency-baseline" }],
}

export const PIPELINE_DECLARATIONS = {
  lint: [
    { entry: "validate-skills" },
    { argv: ["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund", "--silent"] },
    { argv: ["npm", "run", "--silent", "boundaries"] },
  ],
  selftest: [
    { entry: "eval-check" },
    { entry: "eval-harness-tests" },
    { entry: "lib-tests" },
    { entry: "bootstrap-tests" },
    { entry: "check-sensor-parity" },
    { entry: "check-evidence" },
  ],
}

export const SETUP = {
  ciInstall: { argv: ["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"] },
  silentInstall: { argv: ["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund", "--silent"] },
  hookInstallIfMissing: {
    marker: "if [ ! -x node_modules/.bin/depcruise ]; then",
    argv: ["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund", "--silent"],
  },
}

export const WORKFLOW = {
  file: ".github/workflows/skills.yml",
  job: "validate",
  runner: "ubuntu-24.04",
  nodeVersion: "24",
  workJobs: ["static", "tests", "release"],
  installJobs: ["static", "tests", "release"],
  aggregate: {
    job: "validate",
    name: "validate",
    if: "always()",
    needs: ["static", "tests", "release"],
    results: {
      STATIC_RESULT: "static",
      TESTS_RESULT: "tests",
      RELEASE_RESULT: "release",
    },
    run: 'test "$STATIC_RESULT" = success && test "$TESTS_RESULT" = success && test "$RELEASE_RESULT" = success',
  },
  steps: [
    { job: "static", entry: "boundaries", run: "npm run boundaries" },
    { job: "static", entry: "validate-skills" },
    { job: "static", entry: "eval-check" },
    { job: "static", entry: "typecheck", run: "npm run typecheck" },
    { job: "static", entry: "code-lint", run: "npm run lint:code" },
    { job: "static", entry: "dependency-baseline", run: "npm run security:deps" },
    { job: "static", entry: "check-catalog" },
    { job: "static", entry: "docs-check" },
    {
      job: "static",
      entry: "check-changed-specs",
      run: 'node scripts/check-changed-specs.mjs --base "$BASE_SHA"',
      if: "github.event_name == 'pull_request'",
      env: { BASE_SHA: "${{ github.event.pull_request.base.sha }}" },
    },
    { job: "static", entry: "check-sensor-parity" },
    { job: "static", entry: "no-third-party-skills", inlineStep: "No third-party skills redistributed" },
    { job: "tests", entry: "eval-harness-tests", profile: "ci" },
    { job: "tests", entry: "lib-tests" },
    { job: "tests", entry: "bootstrap-tests" },
    { job: "tests", entry: "staleness-tests" },
    { job: "tests", entry: "rust-luminary-tests" },
    { job: "tests", entry: "typed-tests" },
    {
      job: "release",
      entry: "release-check",
      run: "node scripts/check-consumer-smoke.mjs",
    },
  ],
  informationalCommands: ["node --version"],
}

export const HOOK = {
  file: ".githooks/pre-commit",
  requiresSetE: true,
  installIfMissing: SETUP.hookInstallIfMissing,
  steps: [
    { entry: "validate-skills" },
    { entry: "boundaries", argv: ["npm", "run", "--silent", "boundaries"] },
    { entry: "eval-check" },
    { entry: "eval-harness-tests" },
    { entry: "lib-tests" },
    { entry: "bootstrap-tests" },
    { entry: "staleness-tests" },
    { entry: "rust-luminary-tests" },
    { entry: "typed-tests" },
    { entry: "check-sensor-parity" },
    { entry: "check-evidence" },
  ],
}

export const CATALOG = {
  profiles: PROFILES,
  checks: CHECKS,
  requiredChecks: REQUIRED_CHECKS,
  localOnly: LOCAL_ONLY,
  intentionalDifferences: INTENTIONAL_DIFFERENCES,
  packageScripts: PACKAGE_SCRIPTS,
  pipeline: PIPELINE_DECLARATIONS,
  workflow: WORKFLOW,
  hook: HOOK,
  setup: SETUP,
  toolPrerequisites: TOOL_PREREQUISITES,
}

function validWorkflowTimeout(value) {
  if (value === null || value === undefined) return false
  const text = String(value).trim()
  if (!/^\d+$/.test(text)) return false
  const minutes = Number(text)
  return minutes >= 1 && minutes <= 60
}

function workflowRunLines(run) {
  return String(run ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
}

function workflowStepLabel(step, index) {
  if (step.name) return step.name
  if (step.uses) return `uses:${step.uses}`
  if (step.run) return `run:${workflowRunLines(step.run)[0] ?? ""}`
  return `step-${index + 1}`
}

function workflowStepMatches(step, expectedRun) {
  if (!step.run) return false
  const lines = workflowRunLines(step.run)
  const expectedLines = workflowRunLines(expectedRun)
  if (expectedLines.length === 1) {
    return lines.length === 1 ? lines[0] === expectedLines[0] : lines.includes(expectedLines[0])
  }
  return expectedLines.every((line) => lines.includes(line))
}

function renderPermissions(entries) {
  return entries.length ? entries.map((entry) => `${entry.scope}: ${entry.value}`).join(", ") : "(empty)"
}

/**
 * Validate the multi-job Linux CI workflow platform contract purely from text:
 * pinned Linux runners, Node 24, read-only permissions, no path filters/matrix/
 * continue-on-error/secrets, exact command ownership once across bounded
 * parallel work jobs and a fail-closed `always()` aggregate status. Returns
 * deterministic error findings and never executes the workflow.
 */
export function validateWorkflowPlatform(text, catalog = CATALOG) {
  const findings = []
  const add = (rule, subject, message) => {
    findings.push({ level: "error", rule, subject: String(subject), message })
  }
  const source = String(text ?? "")
  if (!source.trim()) {
    add("workflow-drift", "workflow", "workflow text must be a non-empty YAML document")
    return findings
  }
  const workflow = parseWorkflowJobs(source)
  if (!workflow.found) {
    add("workflow-drift", "jobs", "workflow has no jobs block")
    return findings
  }
  const spec = catalog.workflow ?? WORKFLOW
  const workJobs = Array.isArray(spec.workJobs) ? spec.workJobs : []
  const runner = spec.runner ?? "ubuntu-24.04"
  const nodeVersion = String(spec.nodeVersion ?? "24")
  const aggregateSpec = spec.aggregate ?? {}
  const aggregateId = aggregateSpec.job ?? spec.job ?? "validate"
  const installCommand = SETUP.ciInstall.argv.join(" ")
  const installJobs = Array.isArray(spec.installJobs) ? spec.installJobs : workJobs
  const jobById = new Map(workflow.jobs.map((job) => [job.id, job]))
  const entryById = new Map((catalog.checks ?? []).map((entry) => [entry.id, entry]))
  const triggers = workflow.triggers ?? new Map()

  const allowedTriggers = new Set(["push", "pull_request"])
  if (!triggers.has("push") || !triggers.has("pull_request")) {
    add("workflow-drift", "on", "workflow must run on both push and pull_request")
  }
  for (const name of triggers.keys()) {
    if (!allowedTriggers.has(name)) add("workflow-drift", "on", `unexpected workflow trigger: ${name}`)
  }
  for (const [name, info] of triggers) {
    for (const key of info.nestedKeys ?? []) {
      if (key === "paths" || key === "paths-ignore") {
        add("workflow-path-filter", name, `trigger ${name} declares forbidden path filter ${key}`)
      }
    }
  }

  if (!workflow.permissions) {
    add("workflow-permissions", "permissions", "workflow must declare top-level permissions: contents: read")
  } else {
    const writes = workflow.permissions.filter(
      (entry) => /\bwrite\b/i.test(entry.value) || /write-all/i.test(entry.value),
    )
    for (const entry of writes) {
      add(
        "workflow-permissions",
        entry.scope,
        `write permission is forbidden: ${entry.scope}: ${entry.value}`,
      )
    }
    const exactRead =
      workflow.permissions.length === 1 &&
      workflow.permissions[0].scope === "contents" &&
      workflow.permissions[0].value.toLowerCase() === "read"
    if (!exactRead && writes.length === 0) {
      add(
        "workflow-permissions",
        "permissions",
        `top-level permissions must be exactly contents: read, found ${renderPermissions(workflow.permissions)}`,
      )
    }
  }

  const expectedJobIds = new Set([...workJobs, aggregateId])
  for (const job of workflow.jobs) {
    if (!expectedJobIds.has(job.id)) {
      add("workflow-job-ownership", job.id, `unexpected workflow job ${job.id}`)
    }
  }
  for (const id of workJobs) {
    if (!jobById.has(id)) add("workflow-job-ownership", id, `missing required work job ${id}`)
  }
  if (!jobById.has(aggregateId)) {
    add("workflow-aggregate", aggregateId, `missing required aggregate job ${aggregateId}`)
  }

  const specConditional = (spec.steps ?? []).find((step) => step.entry === "check-changed-specs")

  for (const job of workflow.jobs) {
    if (job.runsOn !== runner) {
      add("workflow-runner", job.id, `job ${job.id} must run on ${runner}, found ${job.runsOn ?? "(none)"}`)
    }
    if (job.strategy) add("workflow-matrix", job.id, `job ${job.id} must not use a strategy`)
    if (job.matrix) add("workflow-matrix", job.id, `job ${job.id} must not declare a matrix`)
    if (!validWorkflowTimeout(job.timeoutMinutes)) {
      add(
        "workflow-timeout",
        job.id,
        `job ${job.id} must set timeout-minutes between 1 and 60, found ${job.timeoutMinutes ?? "(none)"}`,
      )
    }
    if (job.continueOnError !== null) {
      add("workflow-drift", job.id, `job ${job.id} must not set continue-on-error`)
    }
    if (job.hasPermissions) {
      const writes = job.permissions.filter(
        (entry) => /\bwrite\b/i.test(entry.value) || /write-all/i.test(entry.value),
      )
      for (const entry of writes) {
        add(
          "workflow-permissions",
          `${job.id}.${entry.scope}`,
          `job ${job.id} write permission is forbidden: ${entry.scope}: ${entry.value}`,
        )
      }
      const exactRead =
        job.permissions.length === 1 &&
        job.permissions[0].scope === "contents" &&
        job.permissions[0].value.toLowerCase() === "read"
      if (!exactRead && writes.length === 0) {
        add(
          "workflow-permissions",
          `${job.id}.permissions`,
          `job ${job.id} permissions must be absent or exactly contents: read, found ${renderPermissions(job.permissions)}`,
        )
      }
    }

    const checkouts = job.steps.filter((step) => step.uses && step.uses.startsWith("actions/checkout@"))
    if (checkouts.length !== 1) {
      add("workflow-drift", job.id, `job ${job.id} needs exactly one pinned actions/checkout step`)
    } else if (
      checkouts[0].with?.["fetch-depth"] !== "0" ||
      checkouts[0].with?.["persist-credentials"] !== "false"
    ) {
      add(
        "workflow-drift",
        job.id,
        `checkout in ${job.id} must set fetch-depth: 0 and persist-credentials: false`,
      )
    }
    const setupNodes = job.steps.filter((step) => step.uses && step.uses.startsWith("actions/setup-node@"))
    if (setupNodes.length !== 1) {
      add("workflow-node-setup", job.id, `job ${job.id} needs exactly one pinned actions/setup-node step`)
    } else if (String(setupNodes[0].with?.["node-version"] ?? "") !== nodeVersion) {
      add(
        "workflow-node-setup",
        job.id,
        `job ${job.id} setup-node must set node-version: ${nodeVersion}`,
      )
    }

    for (let index = 0; index < job.steps.length; index++) {
      const step = job.steps[index]
      const label = workflowStepLabel(step, index)
      if (step.continueOnError !== null) {
        add(
          "workflow-drift",
          `${job.id}:${label}`,
          `continue-on-error is forbidden on ${job.id} step ${label}`,
        )
      }
      if (step.timeoutMinutes !== null && !validWorkflowTimeout(step.timeoutMinutes)) {
        add(
          "workflow-timeout",
          `${job.id}:${label}`,
          `step timeout-minutes must be between 1 and 60, found ${step.timeoutMinutes}`,
        )
      }
      if (step.if !== null) {
        const allowedCondition =
          workJobs.includes(job.id) &&
          specConditional &&
          job.id === specConditional.job &&
          step.name === "Spec contract for changed specs" &&
          step.if === specConditional.if
        if (!allowedCondition) {
          add(
            "workflow-drift",
            `${job.id}:${label}`,
            `workflow step must not be conditional (if: ${step.if})`,
          )
        }
      }
      if (step.uses && !step.uses.startsWith("./")) {
        const at = step.uses.lastIndexOf("@")
        const name = at > 0 ? step.uses.slice(0, at) : step.uses
        const ref = at > 0 ? step.uses.slice(at + 1) : ""
        if (!/^[0-9a-fA-F]{40}$/.test(ref)) {
          add(
            "workflow-action-pin",
            `${job.id}:${name}`,
            `action ${step.uses} must be pinned to a 40-hex commit SHA`,
          )
        } else {
          if (!step.usesComment || !/\bv?\d+\.\d+(?:\.\d+)?\b/.test(step.usesComment)) {
            add(
              "workflow-action-pin",
              `${job.id}:${name}`,
              `pinned action ${name} needs a readable version comment`,
            )
          }
          if (!/^actions\/(checkout|setup-node)@/.test(step.uses)) {
            add(
              "workflow-action-pin",
              `${job.id}:${name}`,
              `unexpected action ${name}; only pinned actions/checkout and actions/setup-node are allowed`,
            )
          }
        }
      }
    }

    if (workJobs.includes(job.id)) {
      if (job.if !== null) {
        add("workflow-drift", job.id, `work job ${job.id} must be unconditional (no if)`)
      }
      if (job.needs.length > 0) {
        add("workflow-drift", job.id, `work job ${job.id} must not declare needs (parallel)`)
      }
      const installCount = job.steps.filter(
        (step) => step.run && workflowRunLines(step.run).includes(installCommand),
      ).length
      if (installJobs.includes(job.id) && installCount !== 1) {
        add(
          "workflow-drift",
          job.id,
          `work job ${job.id} must run ${installCommand} exactly once, found ${installCount}`,
        )
      }
      if (!installJobs.includes(job.id) && installCount !== 0) {
        add("workflow-drift", job.id, `work job ${job.id} must not run install command`)
      }
    }
  }

  const aggregate = jobById.get(aggregateId)
  if (aggregate) {
    if (aggregate.name !== aggregateSpec.name) {
      add(
        "workflow-aggregate",
        aggregateId,
        `aggregate job name must be ${aggregateSpec.name}, found ${aggregate.name ?? "(none)"}`,
      )
    }
    if (aggregate.if !== aggregateSpec.if) {
      add(
        "workflow-aggregate",
        aggregateId,
        `aggregate job ${aggregateId} must have if: ${aggregateSpec.if}, found ${aggregate.if ?? "(none)"}`,
      )
    }
    const expectedNeeds = aggregateSpec.needs ?? workJobs
    const needs = aggregate.needs ?? []
    const uniqueNeeds = new Set(needs)
    if (
      needs.length !== expectedNeeds.length ||
      uniqueNeeds.size !== expectedNeeds.length ||
      expectedNeeds.some((id) => !uniqueNeeds.has(id))
    ) {
      add(
        "workflow-aggregate",
        aggregateId,
        `aggregate needs must list every work job exactly once: ${expectedNeeds.join(", ")}`,
      )
    }
    if (!aggregate.hasSteps || aggregate.steps.length === 0) {
      add("workflow-aggregate", aggregateId, "aggregate job must declare its fail-closed steps")
    }
    const failStep = aggregate.steps.find((step) => step.run === aggregateSpec.run)
    if (!failStep) {
      add(
        "workflow-aggregate",
        aggregateId,
        `aggregate job must include fail-closed result check: ${aggregateSpec.run}`,
      )
    } else {
      if (failStep.if !== null) {
        add("workflow-aggregate", aggregateId, "aggregate fail-closed step must be unconditional")
      }
      const env = failStep.env ?? {}
      const resultEntries = Object.entries(aggregateSpec.results ?? {})
      const expectedEnvKeys = resultEntries.map(([key]) => key)
      for (const key of Object.keys(env)) {
        if (!expectedEnvKeys.includes(key)) {
          add("workflow-aggregate", aggregateId, `unexpected aggregate env var ${key}`)
        }
      }
      for (const [envKey, jobId] of resultEntries) {
        const expectedValue = `\${{ needs.${jobId}.result }}`
        if (env[envKey] !== expectedValue) {
          add(
            "workflow-aggregate",
            aggregateId,
            `aggregate env ${envKey} must be ${expectedValue}, found ${env[envKey] ?? "(none)"}`,
          )
        }
      }
      for (const key of expectedEnvKeys) {
        if (!String(aggregateSpec.run).includes(`test "$${key}" = success`)) {
          add(
            "workflow-aggregate",
            aggregateId,
            `fail-closed aggregate run must test ${key} equals success`,
          )
        }
      }
      if (/\$\{\{/.test(String(failStep.run ?? ""))) {
        add("workflow-aggregate", aggregateId, "aggregate fail-closed run must not interpolate expressions")
      }
      for (const [key, value] of Object.entries(env)) {
        if (/\$\{\{\s*(?:github|inputs)\./.test(String(value))) {
          add(
            "workflow-aggregate",
            aggregateId,
            `aggregate env ${key} must not interpolate untrusted event/input values`,
          )
        }
      }
    }
    for (let index = 0; index < aggregate.steps.length; index++) {
      const step = aggregate.steps[index]
      if (step.run && (!failStep || step !== failStep)) {
        add(
          "workflow-drift",
          `${aggregateId}:${workflowStepLabel(step, index)}`,
          `unexpected command in aggregate job ${aggregateId}: ${workflowRunLines(step.run)[0] ?? ""}`,
        )
      }
      for (const [key, value] of Object.entries(step.env ?? {})) {
        if (/\$\{\{\s*(?:github|inputs)\./.test(String(value))) {
          add(
            "workflow-aggregate",
            aggregateId,
            `aggregate step env ${key} must not interpolate untrusted event/input values`,
          )
        }
      }
    }
  }

  const expectedSteps = Array.isArray(spec.steps) ? spec.steps : []
  const expectedRunLines = new Set()
  const expectedInlineNames = new Set()
  for (const stepSpec of expectedSteps) {
    const entry = entryById.get(stepSpec.entry)
    if (!entry) continue
    if (!Array.isArray(entry.profiles) || !entry.profiles.includes("ci")) {
      add("intentional-difference-mismatch", stepSpec.entry, "workflow step entry lacks the ci profile")
    }
    if (stepSpec.inlineStep) {
      expectedInlineNames.add(stepSpec.inlineStep)
      const matches = []
      for (const job of workflow.jobs) {
        for (const step of job.steps) {
          if (step.name === stepSpec.inlineStep) matches.push({ job, step })
        }
      }
      if (matches.length === 0) {
        add("workflow-drift", stepSpec.entry, `missing workflow step ${stepSpec.inlineStep}`)
        continue
      }
      if (matches.length > 1) {
        add(
          "workflow-drift",
          stepSpec.entry,
          `workflow step ${stepSpec.inlineStep} appears ${matches.length} times`,
        )
      }
      for (const actual of matches) {
        if (actual.job.id !== stepSpec.job) {
          add(
            "workflow-drift",
            stepSpec.entry,
            `workflow step ${stepSpec.inlineStep} must run in job ${stepSpec.job}, found in ${actual.job.id}`,
          )
        }
        if (actual.step.continueOnError !== null) {
          add("workflow-drift", stepSpec.entry, `continue-on-error is set on ${stepSpec.inlineStep}`)
        }
        for (const snippet of entry.inlineWorkflow?.requiredSnippets ?? []) {
          if (!String(actual.step.run ?? "").includes(snippet)) {
            add(
              "workflow-drift",
              stepSpec.entry,
              `workflow step ${stepSpec.inlineStep} is missing snippet ${snippet}`,
            )
          }
        }
      }
      continue
    }
    const expectedRun = stepSpec.run ?? renderShellCommand(argvFor(entry, stepSpec.profile ?? null))
    const expectedLines = workflowRunLines(expectedRun)
    for (const line of expectedLines) expectedRunLines.add(line)
    const matches = []
    for (const job of workflow.jobs) {
      for (const step of job.steps) {
        if (workflowStepMatches(step, expectedRun)) matches.push({ job, step })
      }
    }
    const commandLine = expectedLines[0] ?? expectedRun
    let lineCount = 0
    for (const job of workflow.jobs) {
      for (const step of job.steps) {
        if (!step.run) continue
        lineCount += workflowRunLines(step.run).filter((line) => line === commandLine).length
      }
    }
    if (lineCount === 0) {
      add("workflow-drift", stepSpec.entry, `missing required workflow command: ${expectedRun}`)
      continue
    }
    if (lineCount > 1) {
      add(
        "workflow-drift",
        stepSpec.entry,
        `workflow command must run exactly once, found ${lineCount} copies: ${expectedRun}`,
      )
    }
    for (const actual of matches) {
      if (actual.job.id !== stepSpec.job) {
        add(
          "workflow-drift",
          stepSpec.entry,
          `workflow command must run in job ${stepSpec.job}, found in ${actual.job.id}: ${expectedRun}`,
        )
      }
      if (actual.step.continueOnError !== null) {
        add("workflow-drift", stepSpec.entry, "continue-on-error is set on a required workflow step")
      }
      if (stepSpec.if) {
        if (actual.step.if !== stepSpec.if) {
          add(
            "workflow-drift",
            stepSpec.entry,
            `expected if: ${stepSpec.if}, found ${actual.step.if ?? "(none)"}`,
          )
        }
      } else if (actual.step.if !== null) {
        add(
          "workflow-drift",
          stepSpec.entry,
          `required workflow step must be unconditional, found if: ${actual.step.if}`,
        )
      }
      for (const [key, value] of Object.entries(stepSpec.env ?? {})) {
        if (actual.step.env?.[key] !== value) {
          add(
            "workflow-drift",
            stepSpec.entry,
            `expected env ${key}: ${value}, found ${actual.step.env?.[key] ?? "(none)"}`,
          )
        }
      }
    }
  }

  const allowedLines = new Set(expectedRunLines)
  for (const command of spec.informationalCommands ?? []) allowedLines.add(command)
  for (const job of workflow.jobs) {
    if (job.id === aggregateId) continue
    for (let index = 0; index < job.steps.length; index++) {
      const step = job.steps[index]
      if (!step.run) continue
      if (step.name && expectedInlineNames.has(step.name)) continue
      const label = workflowStepLabel(step, index)
      for (const line of workflowRunLines(step.run)) {
        if (line === installCommand && installJobs.includes(job.id)) continue
        if (allowedLines.has(line)) continue
        add("workflow-drift", `${job.id}:${label}`, `unexpected workflow command: ${line}`)
      }
    }
  }

  findings.sort(
    (a, b) =>
      stringCompare(a.rule, b.rule) ||
      stringCompare(a.subject, b.subject) ||
      stringCompare(a.message, b.message),
  )
  return findings
}

/** Return a catalog entry by id, or null when absent. */
export function checkById(id, checks = CHECKS) {
  return checks.find((entry) => entry.id === id) ?? null
}

/** The argv for an entry, applying a profile-specific override when declared. */
export function argvFor(entry, profile = null) {
  if (!entry) return []
  if (profile && entry.profileArgv && Array.isArray(entry.profileArgv[profile])) {
    return entry.profileArgv[profile]
  }
  return entry.argv
}

function indentOf(line) {
  return line.length - line.trimStart().length
}

function isSkippable(line) {
  const trimmed = line.trim()
  return !trimmed || trimmed.startsWith("#")
}

function splitComment(line) {
  let single = false
  let double = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === "'" && !double) single = !single
    else if (char === '"' && !single) double = !double
    else if (char === "#" && !single && !double && (i === 0 || /\s/.test(line[i - 1]))) {
      return { code: line.slice(0, i), comment: line.slice(i + 1).trim() }
    }
  }
  return { code: line, comment: "" }
}

function stripQuotes(value) {
  const text = String(value ?? "").trim()
  if (
    text.length >= 2 &&
    ((text.startsWith('"') && text.endsWith('"')) ||
      (text.startsWith("'") && text.endsWith("'")))
  ) {
    return text.slice(1, -1)
  }
  return text
}

function parseListValue(value) {
  const trimmed = String(value ?? "").trim()
  if (!trimmed) return []
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map((part) => stripQuotes(part))
      .filter(Boolean)
  }
  return trimmed
    .split(",")
    .map((part) => stripQuotes(part))
    .filter(Boolean)
}

function parsePermissionEntries(lines, index, parentIndent, inlineValue) {
  const entries = []
  const value = String(inlineValue ?? "").trim()
  if (value) {
    if (value.startsWith("{") && value.endsWith("}")) {
      for (const part of value.slice(1, -1).split(",")) {
        const trimmed = part.trim()
        const match = trimmed.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/)
        if (match) entries.push({ scope: match[1], value: stripQuotes(match[2]) })
      }
    } else {
      entries.push({ scope: "(all)", value: stripQuotes(value) })
    }
    return entries
  }
  let childIndent = null
  for (let i = index + 1; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const indent = indentOf(raw)
    if (indent <= parentIndent) break
    if (childIndent === null) childIndent = indent
    if (indent !== childIndent) continue
    const match = splitComment(raw).code.trim().match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/)
    if (match) entries.push({ scope: match[1], value: stripQuotes(match[2]) })
  }
  return entries
}

function parseOnTriggers(lines, startIndex, baseIndent) {
  const triggers = new Map()
  const line = lines[startIndex]
  const codeLine = splitComment(line).code
  const colon = codeLine.indexOf(":")
  const after = colon >= 0 ? codeLine.slice(colon + 1).trim() : ""
  if (after) {
    for (const name of parseListValue(after)) {
      triggers.set(name, { nestedKeys: new Set(), inline: "" })
    }
    return triggers
  }
  let childIndent = null
  let currentTrigger = null
  for (let i = startIndex + 1; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const indent = indentOf(raw)
    if (indent <= baseIndent) break
    if (childIndent === null) childIndent = indent
    const code = splitComment(raw).code.trim()
    if (indent === childIndent) {
      if (code.startsWith("- ")) {
        const name = stripQuotes(code.slice(2).split(":")[0])
        if (name) triggers.set(name, { nestedKeys: new Set(), inline: "" })
        currentTrigger = null
        continue
      }
      const match = code.match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/)
      if (!match) {
        currentTrigger = null
        continue
      }
      currentTrigger = match[1]
      if (!triggers.has(currentTrigger)) {
        triggers.set(currentTrigger, { nestedKeys: new Set(), inline: match[2]?.trim() ?? "" })
      } else {
        triggers.get(currentTrigger).inline = match[2]?.trim() ?? ""
      }
      continue
    }
    if (currentTrigger && indent > childIndent) {
      const nested = code.match(/^([A-Za-z0-9_-]+):/)
      if (nested) triggers.get(currentTrigger).nestedKeys.add(nested[1])
    }
  }
  return triggers
}

function parseNeedsValue(lines, index, propertyIndent, inlineValue) {
  const value = String(inlineValue ?? "").trim()
  if (value) return parseListValue(value)
  const needs = []
  let childIndent = null
  for (let i = index + 1; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const indent = indentOf(raw)
    if (indent <= propertyIndent) break
    if (childIndent === null) childIndent = indent
    if (indent !== childIndent) continue
    const code = splitComment(raw).code.trim()
    if (code.startsWith("- ")) needs.push(stripQuotes(code.slice(2)))
  }
  return needs
}

function parseStepLines(itemLines, stepIndent) {
  const fieldIndent = stepIndent + 2
  const fields = {}
  const env = {}
  const withFields = {}
  let usesComment = ""
  let i = 0
  if (itemLines.length) {
    const first = itemLines[0]
    const dash = first.indexOf("- ")
    const content = dash >= 0 ? first.slice(dash + 2) : first.trimStart()
    itemLines = [`${" ".repeat(fieldIndent)}${content}`, ...itemLines.slice(1)]
  }
  while (i < itemLines.length) {
    const line = itemLines[i]
    if (isSkippable(line)) {
      i++
      continue
    }
    const indent = indentOf(line)
    if (indent !== fieldIndent) {
      i++
      continue
    }
    const { code, comment } = splitComment(line)
    const trimmedCode = code.trim()
    const match = trimmedCode.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!match) {
      i++
      continue
    }
    const key = match[1]
    const value = match[2].trim()
    if (key === "uses") {
      fields.uses = stripQuotes(value)
      usesComment = comment
      i++
      continue
    }
    if (key === "run" && ["|", ">", "|-", ">-"].includes(value)) {
      const block = []
      i++
      while (i < itemLines.length) {
        const next = itemLines[i]
        if (next.trim() && indentOf(next) <= fieldIndent) break
        block.push(next)
        i++
      }
      const nonEmpty = block.filter((entry) => entry.trim())
      const minIndent = nonEmpty.length ? Math.min(...nonEmpty.map(indentOf)) : fieldIndent + 2
      fields[key] = block
        .map((entry) => entry.slice(minIndent))
        .join("\n")
        .replace(/\s+$/, "")
      continue
    }
    if ((key === "env" || key === "with") && value === "") {
      const target = key === "env" ? env : withFields
      i++
      while (i < itemLines.length) {
        const next = itemLines[i]
        if (isSkippable(next)) {
          i++
          continue
        }
        if (indentOf(next) <= fieldIndent) break
        const nested = splitComment(next).code.trim().match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
        if (nested) target[nested[1]] = stripQuotes(nested[2])
        i++
      }
      continue
    }
    fields[key] = key === "run" ? value : stripQuotes(value)
    i++
  }
  return {
    name: fields.name ?? null,
    uses: fields.uses ?? null,
    usesComment: usesComment || null,
    run: fields.run ?? null,
    if: fields.if ?? null,
    continueOnError: fields["continue-on-error"] ?? null,
    timeoutMinutes: fields["timeout-minutes"] ?? null,
    env,
    with: withFields,
  }
}

function parseJobDefinition(id, jobLines, jobIndent) {
  const propertyIndent = jobIndent + 2
  const job = {
    id,
    name: null,
    runsOn: null,
    if: null,
    needs: [],
    timeoutMinutes: null,
    continueOnError: null,
    hasPermissions: false,
    permissions: [],
    strategy: false,
    matrix: false,
    hasSteps: false,
    steps: [],
  }
  let stepsIndex = -1
  for (let k = 0; k < jobLines.length; k++) {
    const raw = jobLines[k]
    if (isSkippable(raw)) continue
    const indent = indentOf(raw)
    const { code } = splitComment(raw)
    const trimmedCode = code.trim()
    if (indent > propertyIndent && /^matrix:/.test(trimmedCode)) job.matrix = true
    if (indent !== propertyIndent) continue
    const match = trimmedCode.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!match) continue
    const key = match[1]
    const value = match[2].trim()
    if (key === "steps") {
      job.hasSteps = true
      if (stepsIndex < 0) stepsIndex = k
    } else if (key === "needs") {
      job.needs = parseNeedsValue(jobLines, k, propertyIndent, value)
    } else if (key === "permissions") {
      job.hasPermissions = true
      job.permissions = parsePermissionEntries(jobLines, k, propertyIndent, value)
    } else if (key === "runs-on") {
      job.runsOn = value || "(block)"
    } else if (key === "if") {
      job.if = value
    } else if (key === "timeout-minutes") {
      job.timeoutMinutes = value
    } else if (key === "continue-on-error") {
      job.continueOnError = value
    } else if (key === "strategy") {
      job.strategy = true
      if (/matrix/.test(value)) job.matrix = true
    } else if (key === "matrix") {
      job.matrix = true
    } else if (key === "name") {
      job.name = value
    }
  }
  if (stepsIndex >= 0) {
    const items = []
    let current = null
    let stepIndent = null
    for (let k = stepsIndex + 1; k < jobLines.length; k++) {
      const raw = jobLines[k]
      if (isSkippable(raw)) {
        if (current) current.push(raw)
        continue
      }
      const indent = indentOf(raw)
      if (indent <= propertyIndent) break
      if (stepIndent === null) stepIndent = indent
      const trimmed = raw.trimStart()
      if (indent === stepIndent && trimmed.startsWith("- ")) {
        if (current) items.push(current)
        current = [raw]
        continue
      }
      if (current) current.push(raw)
    }
    if (current) items.push(current)
    job.steps = items.map((item) => parseStepLines(item, stepIndent ?? propertyIndent + 2))
  }
  return job
}

/**
 * Parse the jobs, top-level triggers and permissions of a GitHub Actions
 * workflow text. Pure text-in / data-out; no filesystem, process or execution.
 */
export function parseWorkflowJobs(text) {
  const lines = String(text ?? "").split(/\r?\n/)
  let onIndex = -1
  let permissionsIndex = -1
  let jobsIndex = -1
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    if (indentOf(raw) !== 0) continue
    const code = splitComment(raw).code.trim()
    const match = code.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!match) continue
    if (match[1] === "on" && onIndex < 0) onIndex = i
    else if (match[1] === "permissions" && permissionsIndex < 0) permissionsIndex = i
    else if (match[1] === "jobs" && jobsIndex < 0) jobsIndex = i
  }
  const triggers = onIndex >= 0 ? parseOnTriggers(lines, onIndex, indentOf(lines[onIndex])) : new Map()
  let permissions = null
  if (permissionsIndex >= 0) {
    const inline = splitComment(lines[permissionsIndex]).code.match(/^permissions:\s*(.*)$/)
    permissions = parsePermissionEntries(
      lines,
      permissionsIndex,
      indentOf(lines[permissionsIndex]),
      inline ? inline[1] : "",
    )
  }
  const jobs = []
  let found = false
  if (jobsIndex >= 0) {
    found = true
    const jobsIndent = indentOf(lines[jobsIndex])
    let headerIndent = null
    let i = jobsIndex + 1
    while (i < lines.length) {
      const raw = lines[i]
      if (isSkippable(raw)) {
        i++
        continue
      }
      const indent = indentOf(raw)
      if (indent <= jobsIndent) break
      if (headerIndent === null) headerIndent = indent
      if (indent !== headerIndent) {
        i++
        continue
      }
      const match = splitComment(raw).code.trim().match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
      if (!match) {
        i++
        continue
      }
      const id = match[1]
      let j = i + 1
      const jobLines = []
      while (j < lines.length) {
        const next = lines[j]
        if (isSkippable(next)) {
          jobLines.push(next)
          j++
          continue
        }
        const nextIndent = indentOf(next)
        if (nextIndent <= jobsIndent) break
        if (nextIndent === headerIndent) break
        jobLines.push(next)
        j++
      }
      jobs.push(parseJobDefinition(id, jobLines, headerIndent))
      i = j
    }
  }
  return { found, triggers, permissions, jobs }
}

/** Parse the steps of the `validate` job from a GitHub Actions workflow text. */
export function parseWorkflowValidateJob(text) {
  const workflow = parseWorkflowJobs(text)
  const job = workflow.jobs.find((item) => item.id === "validate")
  if (!workflow.found || !job) return { found: false, job: null, steps: [] }
  return {
    found: true,
    job: "validate",
    steps: job.steps,
    name: job.name,
    if: job.if,
    needs: job.needs,
    runsOn: job.runsOn,
    timeoutMinutes: job.timeoutMinutes,
  }
}

/** Parse the deterministic commands and set -e from the pre-commit hook. */
export function parseHookCommands(text) {
  const lines = String(text ?? "").split(/\r?\n/)
  let hasSetE = false
  const commands = []
  const installCommands = []
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    if (line === "set -e") {
      hasSetE = true
      continue
    }
    if (!/^(node |npm (?:ci|run) )/.test(line)) continue
    const cleaned = line.replace(/\s*>\s*\/dev\/null\s*$/, "").trim()
    if (cleaned.startsWith("npm ci ")) installCommands.push(cleaned)
    else commands.push(cleaned)
  }
  return { hasSetE, commands, installCommands }
}

/** Parse the `lint` and `selftest` gate declarations from docs/pipeline.md. */
export function parsePipelineGates(text) {
  const source = String(text ?? "")
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match) throw new Error("docs/pipeline.md has no YAML frontmatter")
  let lint = null
  let selftest = null
  for (const raw of match[1].split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, "")
    const lintMatch = line.match(/^lint:\s*(.*)$/)
    if (lintMatch) {
      lint = lintMatch[1].trim()
      continue
    }
    const selftestMatch = line.match(/^selftest:\s*(.*)$/)
    if (selftestMatch) selftest = selftestMatch[1].trim()
  }
  return { lint, selftest }
}

function renderSegments(segments, entryById, profile = null) {
  if (!Array.isArray(segments)) return null
  const parts = []
  for (const segment of segments) {
    if (Array.isArray(segment.argv)) {
      parts.push(renderShellCommand(segment.argv))
      continue
    }
    const entry = entryById.get(segment.entry)
    if (!entry) return null
    parts.push(renderShellCommand(argvFor(entry, profile ?? segment.profile ?? null)))
  }
  return parts.join(" && ")
}

function stringCompare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

function hasShellSyntax(value) {
  return typeof value !== "string" || /(&&|\|\||[;|<>`]|\$\(|\r|\n|["'\\]|\s)/.test(value)
}

const SAFE_GLOB_PATTERN = /^[A-Za-z0-9._/*-]+$/

/** A repo-relative glob made only of safe path, wildcard and literal characters. */
export function isSafeGlobPattern(value) {
  if (typeof value !== "string" || !value || !SAFE_GLOB_PATTERN.test(value)) return false
  if (value.startsWith("/") || value.includes("\\")) return false
  return !value.split("/").some((segment) => segment === "" || segment === "." || segment === "..")
}

function renderShellArg(value) {
  if (typeof value === "string" && value.includes("**")) {
    return isSafeGlobPattern(value) ? `"${value}"` : String(value)
  }
  return String(value)
}

/** Render argv as one shell-safe command string, double-quoting safe glob args. */
export function renderShellCommand(argv) {
  if (!Array.isArray(argv)) return ""
  return argv.map(renderShellArg).join(" ")
}

/** Validate catalog integrity and exact parity against supplied repository facts. */
export function validateCatalog({ catalog = CATALOG, sources } = {}) {
  const findings = []
  const add = (rule, subject, message) => {
    findings.push({ level: "error", rule, subject: String(subject), message })
  }
  if (!sources || typeof sources !== "object") {
    throw new Error("validateCatalog requires sources")
  }

  const profiles = catalog.profiles ?? {}
  const profileNames = new Set(Object.keys(profiles))
  const checks = Array.isArray(catalog.checks) ? catalog.checks : []
  const entryById = new Map()
  const seenIds = new Set()
  const discoveredTests = new Map()

  for (const entry of checks) {
    if (!entry || typeof entry !== "object") {
      add("catalog-invalid-entry", "checks", "entry must be an object")
      continue
    }
    const id = typeof entry.id === "string" && entry.id ? entry.id : "(missing-id)"
    if (seenIds.has(id)) add("duplicate-check-id", id, `duplicate catalog check id ${id}`)
    seenIds.add(id)
    if (!entryById.has(id)) entryById.set(id, entry)

    if (id === "(missing-id)") add("catalog-invalid-entry", id, "check id must be a non-empty string")
    if (typeof entry.title !== "string" || !entry.title)
      add("catalog-invalid-entry", id, "title must be a non-empty string")
    if (typeof entry.description !== "string" || !entry.description)
      add("catalog-invalid-entry", id, "description must be a non-empty string")
    if (entry.modality !== "model-free")
      add("non-model-free-check", id, "catalog checks must be model-free")
    if (!Array.isArray(entry.argv) || entry.argv.length === 0)
      add("catalog-invalid-entry", id, "argv must be a non-empty array")
    else {
      if (entry.argv.some(hasShellSyntax))
        add("shell-in-argv", id, "argv entries must be literal arguments without shell syntax")
      for (const arg of entry.argv) {
        if (typeof arg === "string" && arg.includes("*") && !isSafeGlobPattern(arg))
          add("unsafe-glob", id, `argv glob must be a shell-safe repo-relative glob: ${arg}`)
      }
    }
    if (!Array.isArray(entry.profiles) || entry.profiles.length === 0) {
      add("catalog-invalid-entry", id, "profiles must be a non-empty array")
    } else {
      for (const profile of entry.profiles) {
        if (!profileNames.has(profile)) add("unknown-profile", id, `unknown profile ${profile}`)
      }
    }
    if (entry.profileArgv !== undefined) {
      for (const [profile, argv] of Object.entries(entry.profileArgv)) {
        if (!profileNames.has(profile)) add("unknown-profile", id, `unknown profile ${profile}`)
        if (!Array.isArray(argv) || argv.length === 0)
          add("catalog-invalid-entry", id, `profileArgv.${profile} must be a non-empty array`)
        else {
          if (argv.some(hasShellSyntax))
            add("shell-in-argv", id, `profileArgv.${profile} carries shell syntax`)
          for (const arg of argv) {
            if (typeof arg === "string" && arg.includes("*") && !isSafeGlobPattern(arg))
              add("unsafe-glob", id, `profileArgv.${profile} glob must be shell-safe: ${arg}`)
          }
        }
      }
    }
    if (!["required", "advisory"].includes(entry.classification))
      add("catalog-invalid-entry", id, "classification must be required|advisory")
    if (!EFFECT_CLASSES.includes(entry.effect))
      add("catalog-invalid-entry", id, `effect must be one of ${EFFECT_CLASSES.join(", ")}`)
    if (!Array.isArray(entry.prerequisites) || entry.prerequisites.length === 0)
      add("catalog-invalid-entry", id, "prerequisites must be a non-empty array")
    if (!Number.isInteger(entry.timeoutSeconds) || entry.timeoutSeconds <= 0)
      add("catalog-invalid-entry", id, "timeoutSeconds must be a positive integer")
    if (
      !entry.exitCodes ||
      typeof entry.exitCodes !== "object" ||
      !Object.hasOwn(entry.exitCodes, "0") ||
      Object.values(entry.exitCodes).some((value) => typeof value !== "string")
    )
      add("catalog-invalid-entry", id, "exitCodes must describe string meanings and include 0")
    if (typeof entry.output !== "string" || !entry.output)
      add("catalog-invalid-entry", id, "output must be a non-empty string")
    if (!Array.isArray(entry.skipRules))
      add("catalog-invalid-entry", id, "skipRules must be an array")
    if (typeof entry.owner !== "string" || !entry.owner)
      add("catalog-invalid-entry", id, "owner must be a non-empty string")
    if (!Array.isArray(entry.intentionalDifferences))
      add("catalog-invalid-entry", id, "intentionalDifferences must be an array")
    if (!Array.isArray(entry.files) || entry.files.length === 0)
      add("catalog-invalid-entry", id, "files must be a non-empty array")
    if (entry.testGlobs !== undefined) {
      if (!Array.isArray(entry.testGlobs) || entry.testGlobs.length === 0)
        add("catalog-invalid-entry", id, "testGlobs must be a non-empty array")
      else {
        for (const glob of entry.testGlobs) {
          if (!isSafeGlobPattern(glob)) {
            add(
              "unsafe-glob",
              id,
              `test glob must be a shell-safe repo-relative glob: ${JSON.stringify(glob)}`,
            )
            continue
          }
          const matches = typeof sources.expandGlob === "function" ? sources.expandGlob(glob) : []
          if (!matches.length) add("empty-test-glob", id, `test glob ${glob} matches no files`)
          for (const file of matches) {
            const owners = discoveredTests.get(file) ?? []
            owners.push(id)
            discoveredTests.set(file, owners)
          }
          const declared = [
            ...(Array.isArray(entry.argv) ? entry.argv : []),
            ...Object.values(entry.profileArgv ?? {}).flat(),
          ]
          if (!declared.includes(glob)) add("test-glob-mismatch", id, `test glob ${glob} is absent from argv`)
        }
      }
    }
  }

  for (const [file, owners] of discoveredTests) {
    if (owners.length > 1) {
      add(
        "duplicate-test-discovery",
        file,
        `test file is discovered more than once by ${owners.join(", ")}`,
      )
    }
  }

  // Required checks and source-referenced checks must exist and stay required.
  const required = Array.isArray(catalog.requiredChecks) ? catalog.requiredChecks : []
  for (const id of required) {
    const entry = entryById.get(id)
    if (!entry) add("missing-required-check", id, `required check ${id} is absent from the catalog`)
    else if (entry.classification !== "required")
      add("required-advisory-downgrade", id, `required check ${id} is marked ${entry.classification}`)
  }

  const requireEntry = (id, source) => {
    const entry = entryById.get(id)
    if (!entry) {
      add("unknown-check", id, `${source} references unknown check ${id}`)
      return null
    }
    if (entry.classification !== "required")
      add("required-advisory-downgrade", id, `${source} requires ${id} but catalog marks it ${entry.classification}`)
    return entry
  }

  for (const [script, segments] of Object.entries(catalog.packageScripts ?? {})) {
    for (const segment of Array.isArray(segments) ? segments : []) {
      if (segment.entry) requireEntry(segment.entry, `package script ${script}`)
    }
  }
  for (const [gate, segments] of Object.entries(catalog.pipeline ?? {})) {
    for (const segment of Array.isArray(segments) ? segments : []) {
      if (segment.entry) requireEntry(segment.entry, `pipeline ${gate}`)
    }
  }
  for (const step of catalog.hook?.steps ?? []) requireEntry(step.entry, "pre-commit hook")
  for (const step of catalog.workflow?.steps ?? []) {
    if (step.entry) requireEntry(step.entry, "CI workflow")
  }

  // Local-only paid evals remain outside the catalog and all gates.
  const localOnly = Array.isArray(catalog.localOnly) ? catalog.localOnly : []
  for (const item of localOnly) {
    if (!item || typeof item !== "object" || !item.id) add("catalog-invalid-entry", "localOnly", "localOnly entry needs an id")
    else {
      if (item.modality !== "paid-model")
        add("paid-eval-policy", item.id, "local-only entry must be paid-model")
      if (item.runs !== "local-only")
        add("paid-eval-policy", item.id, "paid evaluations stay local-only")
      if (item.requiredInCi !== false)
        add("paid-eval-policy", item.id, "paid evaluations are never required in CI")
      if (entryById.has(item.id))
        add("paid-eval-policy", item.id, "paid evaluation id overlaps the deterministic catalog")
    }
  }
  const paidCommand = /scripts\/eval\.mjs\s+(?:run|compare)\b|inspect\s+--judge/
  for (const [label, text] of [
    ["workflow", sources.workflowText],
    ["pipeline", sources.pipelineText],
    ["hook", sources.hookText],
    ["package.json", JSON.stringify(sources.packageJson ?? {})],
  ]) {
    if (paidCommand.test(String(text ?? ""))) {
      add("intentional-difference-mismatch", `${label}-paid-eval`, `paid evaluation command is wired into ${label}`)
    }
  }

  // Intentional differences must be declared with unique ids.
  const differences = Array.isArray(catalog.intentionalDifferences) ? catalog.intentionalDifferences : []
  const diffIds = new Set()
  for (const diff of differences) {
    if (!diff || typeof diff !== "object" || !diff.id || !diff.summary) {
      add("catalog-invalid-entry", "intentionalDifferences", "difference needs id and summary")
      continue
    }
    if (diffIds.has(diff.id)) add("duplicate-difference-id", diff.id, "duplicate intentional difference id")
    diffIds.add(diff.id)
  }
  const expectedDifferences = [
    "check-evidence-local-only",
    "spec-check-pr-only",
    "hook-subset",
    "legacy-aliases-preserved",
    "code-lint-baseline",
    "ci-coverage-flag",
    "paid-evals-local-only",
    "install-variants",
  ]
  for (const id of expectedDifferences) {
    if (!diffIds.has(id))
      add("intentional-difference-mismatch", id, `declared intentional difference ${id} is missing`)
  }

  // Files, scripts and test globs referenced by the catalog must exist.
  const scriptToken = /^(?:scripts|bin)\/[^\s]+\.(?:mjs|js|ts)$/
  for (const entry of entryById.values()) {
    for (const file of Array.isArray(entry.files) ? entry.files : []) {
      if (typeof file !== "string" || !file) {
        add("catalog-invalid-entry", entry.id, "files entries must be non-empty strings")
        continue
      }
      if (file.includes("*")) {
        const matches = sources.expandGlob(file)
        if (!matches.length) add("empty-test-glob", entry.id, `file glob ${file} matches no files`)
      } else if (typeof sources.exists === "function" && !sources.exists(file)) {
        add("missing-file", entry.id, `referenced file does not exist: ${file}`)
      } else if (typeof sources.isFile === "function" && !sources.isFile(file)) {
        add("missing-file", entry.id, `referenced path is not a file: ${file}`)
      }
    }
    const allArgv = [
      ...(Array.isArray(entry.argv) ? entry.argv : []),
      ...Object.values(entry.profileArgv ?? {}).flat(),
    ]
    for (const arg of allArgv) {
      if (!scriptToken.test(arg) || arg.includes("*")) continue
      if (typeof sources.exists === "function" && !sources.exists(arg)) {
        add("missing-file", entry.id, `referenced script does not exist: ${arg}`)
      }
    }
  }

  // Package scripts: exact expected commands, no extra or missing scripts.
  const packageScripts = sources.packageJson?.scripts ?? {}
  const expectedScripts = {}
  for (const [name, segments] of Object.entries(catalog.packageScripts ?? {})) {
    const rendered = renderSegments(segments, entryById)
    if (rendered !== null) expectedScripts[name] = rendered
  }
  for (const [name, expected] of Object.entries(expectedScripts)) {
    if (!(name in packageScripts)) {
      add("package-drift", name, `package.json is missing required script ${name}`)
    } else if (packageScripts[name] !== expected) {
      add("package-drift", name, `expected "${expected}", found "${packageScripts[name]}"`)
    }
  }
  for (const name of Object.keys(packageScripts)) {
    if (!(name in expectedScripts)) {
      add("package-drift", name, `package.json script ${name} is not represented in the catalog`)
    }
  }
  const toolPrerequisites = catalog.toolPrerequisites ?? TOOL_PREREQUISITES
  if (sources.packageJson?.engines?.node !== toolPrerequisites.node) {
    add(
      "package-drift",
      "engines.node",
      `expected "${toolPrerequisites.node}", found "${sources.packageJson?.engines?.node ?? ""}"`,
    )
  }
  const actualDevDependencies = sources.packageJson?.devDependencies ?? {}
  const expectedDevDependencies = toolPrerequisites.devDependencies ?? {}
  for (const [name, expected] of Object.entries(expectedDevDependencies)) {
    if (actualDevDependencies[name] !== expected) {
      add(
        "package-drift",
        `devDependencies.${name}`,
        `expected pinned "${expected}", found "${actualDevDependencies[name] ?? ""}"`,
      )
    }
  }
  for (const name of Object.keys(actualDevDependencies)) {
    if (!(name in expectedDevDependencies)) {
      add("package-drift", `devDependencies.${name}`, `unexpected development dependency ${name}`)
    }
  }
  const actualDependencies = sources.packageJson?.dependencies ?? {}
  const expectedDependencies = toolPrerequisites.dependencies ?? {}
  for (const [name, expected] of Object.entries(expectedDependencies)) {
    if (actualDependencies[name] !== expected) {
      add(
        "package-drift",
        `dependencies.${name}`,
        `expected pinned "${expected}", found "${actualDependencies[name] ?? ""}"`,
      )
    }
  }
  for (const name of Object.keys(actualDependencies)) {
    if (!(name in expectedDependencies)) {
      add("package-drift", `dependencies.${name}`, `unexpected runtime dependency ${name}`)
    }
  }

  // Pipeline lint/selftest: exact parity with the catalog renderer.
  const pipelineGates = parsePipelineGates(sources.pipelineText)
  for (const gate of ["lint", "selftest"]) {
    const expected = renderSegments(catalog.pipeline?.[gate], entryById)
    const actual = pipelineGates[gate]
    if (actual === null || actual === undefined || actual === "") {
      add("pipeline-drift", gate, `docs/pipeline.md frontmatter has no ${gate} gate`)
    } else if (expected === null) {
      add("pipeline-drift", gate, `catalog cannot render ${gate} gate`)
    } else if (actual.trim() !== expected) {
      add("pipeline-drift", gate, `expected "${expected}", found "${actual.trim()}"`)
    }
  }

  // Pre-commit hook: exact command set, install-if-missing and set -e.
  const hook = parseHookCommands(sources.hookText)
  const expectedHookCommands = []
  for (const step of catalog.hook?.steps ?? []) {
    const entry = entryById.get(step.entry)
    if (!entry) continue
    if (!Array.isArray(entry.profiles) || !entry.profiles.includes("hook")) {
      add("intentional-difference-mismatch", step.entry, "hook step entry lacks the hook profile")
    }
    expectedHookCommands.push(
      Array.isArray(step.argv) ? renderShellCommand(step.argv) : renderShellCommand(argvFor(entry, null)),
    )
  }
  if (hook.hasSetE !== Boolean(catalog.hook?.requiresSetE)) {
    add("hook-drift", "set -e", `expected set -e=${Boolean(catalog.hook?.requiresSetE)}, found ${hook.hasSetE}`)
  }
  if (JSON.stringify(hook.commands) !== JSON.stringify(expectedHookCommands)) {
    add(
      "hook-drift",
      "commands",
      `expected [${expectedHookCommands.join(" | ")}], found [${hook.commands.join(" | ")}]`,
    )
  }
  const expectedHookInstall = catalog.hook?.installIfMissing?.argv?.join(" ") ?? ""
  const hookInstall = hook.installCommands
  if (hookInstall.length !== 1 || hookInstall[0] !== expectedHookInstall) {
    add(
      "hook-drift",
      "install",
      `expected [${expectedHookInstall}], found [${hookInstall.join(" | ")}]`,
    )
  }
  for (const entry of entryById.values()) {
    const isHookStep = (catalog.hook?.steps ?? []).some((step) => step.entry === entry.id)
    const declaresHook = Array.isArray(entry.profiles) && entry.profiles.includes("hook")
    if (declaresHook !== isHookStep) {
      add(
        "intentional-difference-mismatch",
        entry.id,
        declaresHook ? "declares hook profile but is not a hook step" : "is a hook step without the hook profile",
      )
    }
  }

  // Multi-job Linux CI workflow: platform invariants, command ownership,
  // exact-once parity, install per work job and fail-closed aggregate status.
  const platformFindings = validateWorkflowPlatform(sources.workflowText, catalog)
  for (const finding of platformFindings) findings.push(finding)

  const workflowEntryIdsCatalog = new Set(
    (catalog.workflow?.steps ?? []).filter((step) => step.entry).map((step) => step.entry),
  )
  for (const entry of entryById.values()) {
    if (!Array.isArray(entry.profiles) || !entry.profiles.includes("ci")) continue
    const directly = workflowEntryIdsCatalog.has(entry.id)
    const indirectly = entry.via && workflowEntryIdsCatalog.has(entry.via)
    if (!directly && !indirectly) {
      add(
        "intentional-difference-mismatch",
        entry.id,
        "declares ci profile but is not represented in the workflow",
      )
    }
  }
  const workflowDocument = parseWorkflowJobs(sources.workflowText)
  const workflowActualSteps = workflowDocument.jobs.flatMap((job) => job.steps)

  // Explicit intentional-difference assertions matched to actual files.
  const workflowEntryIds = new Set((catalog.workflow?.steps ?? []).map((step) => step.entry))
  const checkEvidence = entryById.get("check-evidence")
  if (checkEvidence) {
    const local = checkEvidence.profiles.includes("full") && !checkEvidence.profiles.includes("ci")
    const hookHas = hook.commands.some((cmd) => cmd.includes("scripts/check-evidence.mjs"))
    const selftestHas = String(pipelineGates.selftest ?? "").includes("scripts/check-evidence.mjs")
    const workflowHas = workflowEntryIds.has("check-evidence") || /scripts\/check-evidence\.mjs/.test(String(sources.workflowText))
    if (!local || !hookHas || !selftestHas || workflowHas) {
      add(
        "intentional-difference-mismatch",
        "check-evidence-local-only",
        `expected full/hook-only without ci (local=${local}, hook=${hookHas}, selftest=${selftestHas}, workflow=${workflowHas})`,
      )
    }
  }
  const specStep = (catalog.workflow?.steps ?? []).find((step) => step.entry === "spec-check")
  const changedStep = (catalog.workflow?.steps ?? []).find((step) => step.entry === "check-changed-specs")
  const actualSpecStep = workflowActualSteps.find((step) => step.name === "Spec contract for changed specs")
  if (
    specStep ||
    !changedStep ||
    changedStep.if !== "github.event_name == 'pull_request'" ||
    workflowEntryIds.has("spec-check") ||
    !actualSpecStep ||
    actualSpecStep.if !== "github.event_name == 'pull_request'" ||
    actualSpecStep.run !== 'node scripts/check-changed-specs.mjs --base "$BASE_SHA"'
  ) {
    add("intentional-difference-mismatch", "spec-check-pr-only", "CI changed-spec step must stay PR-only via check-changed-specs")
  }
  const hookEntrySet = new Set((catalog.hook?.steps ?? []).map((step) => step.entry))
  for (const id of ["typecheck", "code-lint", "dependency-baseline", "check-catalog", "docs-check", "check-changed-specs", "spec-check", "release-check", "no-third-party-skills"]) {
    if (hookEntrySet.has(id)) {
      add("intentional-difference-mismatch", "hook-subset", `${id} must not enter the pre-commit hook subset yet`)
    }
  }
  const harness = entryById.get("eval-harness-tests")
  if (harness) {
    const ciArgv = argvFor(harness, "ci")
    const fullArgv = argvFor(harness, null)
    const workflowHasCoverage = /\bnode --test --experimental-test-coverage scripts\/lib\/evals\/\*\.test\.mjs\b/.test(
      String(sources.workflowText),
    )
    const selftestHasCoverage = /\bnode --test --experimental-test-coverage\b/.test(
      String(packageScripts.selftest ?? ""),
    )
    if (
      !ciArgv.includes("--experimental-test-coverage") ||
      fullArgv.includes("--experimental-test-coverage") ||
      !workflowHasCoverage ||
      selftestHasCoverage
    ) {
      add("intentional-difference-mismatch", "ci-coverage-flag", "CI coverage report flag drifted from the catalog")
    }
  }
  const silentInstall = SETUP.silentInstall.argv.join(" ")
  const ciInstall = SETUP.ciInstall.argv.join(" ")
  const pipelineLint = String(pipelineGates.lint ?? "")
  const hookInstallText = (sources.hookText ?? "").split(/\r?\n/).map((line) => line.trim())
  if (
    !pipelineLint.includes(silentInstall) ||
    !hookInstallText.includes(silentInstall) ||
    !workflowActualSteps.some((step) => step.run && step.run.split(/\r?\n/).map((l) => l.trim()).includes(ciInstall))
  ) {
    add("intentional-difference-mismatch", "install-variants", "install command variants drifted from the catalog")
  }

  findings.sort(
    (a, b) =>
      stringCompare(a.rule, b.rule) ||
      stringCompare(a.subject, b.subject) ||
      stringCompare(a.message, b.message),
  )
  return findings
}
