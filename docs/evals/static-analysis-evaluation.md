# Static-analysis lint tooling evaluation evidence (SPEC-0210 / TASK-235)

Model-free, isolated temporary-install evidence for the `V2.30.0` `#91`/`#110`
read-only static-analysis evaluation (`SPEC-0210`). Analysis and decision record:
[`docs/analysis/architecture/static-analysis-evaluation.md`](../analysis/architecture/static-analysis-evaluation.md).
Frozen fixture/oracle (pre-declared constraints, criteria, seeded cases,
candidate manifest, repo input digests):
[`docs/analysis/architecture/static-analysis-fixtures.json`](../analysis/architecture/static-analysis-fixtures.json)
(`SPEC-0210` fixture SHA-256 `242f5e9ef61b4f76d251615e90544c1d9f7920f8d4516e2e60f034bb6dcf29c4`).

No candidate was adopted, configured or installed in the repository. No model or
paid draw was made. Network access occurred only for isolated registry metadata,
exact-pinned temp installs and `npm audit` metadata; post-install lint runs were
verified under a network-deny sandbox. Temp installs/workspaces were removed after
capture. Only the five declared SPEC-0210 files changed.

## Pinned inputs, host and fixture summary

| Field | Value |
| --- | --- |
| Branch / base commit | `pdlc/SPEC-0210-static-analysis-lint-tooling-evaluation` / `d5a10f6d4f6310da3f941323ca4cf4852c67f267` (evaluation baseline `d5a10f6`) |
| Evaluation date | 2026-12-20 |
| Host / OS | `Ricardos-MacBook-Pro.local`, macOS 27.2.1 (BuildVersion 26B131), Darwin 27.2.0 |
| CPU / memory | Apple M4 Max, 14 logical CPUs; 38654705664 bytes |
| Node / npm / git | Node `v24.22.3`, npm `11.19.1`, Git `2.56.1` |
| Registry / auth | `https://registry.npmjs.org/`; no `NPM_TOKEN`/`NODE_AUTH_TOKEN`/`_AUTH_TOKEN`/`NPM_CONFIG__AUTH`, no authToken config; no repo credential/.npmrc change |
| Temp work root | `/private/var/folders/4y/djb3lgn91gl9t5hxytq19y600000gn/T/spec-0210-work` (macOS temp outside repo; `/var` symlink to `/private/var`; removed after capture) |
| Frozen fixture | `docs/analysis/architecture/static-analysis-fixtures.json` SHA-256 `242f5e9ef61b4f76d251615e90544c1d9f7920f8d4516e2e60f034bb6dcf29c4` (156,101 bytes) |
| Seeded cases | 7: `explicit-any`, `non-null-assertion`, `ts-ignore`, `ts-expect-error`, `unsafe-double-cast`, `clean-baseline`, `type-error-control` |
| Evaluation-baseline strict TS corpus | 38 `src/**/*.ts` files at `d5a10f6`, 1,033,451 bytes, 29,916 newline-split lines, aggregate SHA-256 `a0267718bd87e208b840369c0ccda784531d08e3350906c731b06d5eef97c1cf` |

### Repository input digests (frozen evaluation-baseline snapshot at `d5a10f6`)

| Path | Bytes | SHA-256 |
| --- | --- | --- |
| package.json | 1460 | 9cd4d01abe9dfbef671c5871ff1c90b692a249fe16946297b40c9df00374dc5b |
| package-lock.json | 139944 | a2d459df6717c9edaae7516b410322fe68f612b294674a1271718dd3bd86dac6 |
| tsconfig.json | 566 | 755ffdbe53ad3f3012f46da851b0e53999a442db427aa7471c133f76b01899e7 |
| .dependency-cruiser.mjs | 9179 | 48c480cca8244093358536601a0c676ed66fc7a7d720bfe225950851a2472a9f |
| .github/workflows/skills.yml | 4434 | 666b693c85deaf1da13dd0f5bba6a550b7d2d5f14058dc01ae2cedf9806debff |
| .githooks/pre-commit | 1757 | 290f25e1de14c336f7572d0d82abf28e793e2f56a4900464a6981f010953434f |
| docs/pipeline.md | 6703 | cfae14a58c170924ff5d64648960c26aad1c6ee09df3dcc30fde094cb668fbbf |
| docs/analysis/architecture/typescript-migration-rules.md | 32330 | 574a1d309bee68614bbb06ec9ca6ea15ae45a4f5a461e53cbff52e53ac51adc0 |
| docs/analysis/architecture/engineering-assessment.md | 67375 | 9844b282cf622e5b247ebb75b804b19f0dd9bfa81e6b9fd0db85c1744da8e512 |
| docs/evals/architecture-tooling.md | 12294 | 5ad5d494c48e184987f951c82095938c3998be6f35f8f3305c1e1e47ddadc488 |
| docs/analysis/architecture/schema-tooling-spike.md | 29140 | aed8680f12fb04e673e2858e7d7e0b5e946c06d9f151e06386fa8e33975ac84c |
| docs/evals/schema-tooling.md | 36122 | 9e0b4f932fcf0fc73fdeb5a7873d7756e8730ab87ef9bb861c477a7bdec44854 |

These digests are frozen evaluation-baseline records at `d5a10f6`; later approved
V2.30.0 slices legitimately change some of these inputs (SPEC-0207 test discovery
edited `package.json`, check-catalog, `.github/workflows/skills.yml`,
`.githooks/pre-commit` and the migration-rules doc and added
`src/kernel/contracts/markdown.test.ts`; SPEC-0208/0209 add/change evidence/CLI
sources). The model-free validation test checks fixture record integrity,
referenced path existence and live no-candidate-adoption facts rather than
current-tree byte equality.

Seeded case source digests (frozen in the fixture; each case source is embedded there):
| Case | Category | Violation | tsc expected exit | Source SHA-256 |
| --- | --- | --- | --- | --- |
| explicit-any | explicit-any | true | 0 | 05ebab0ad8fe34e94f2fcc79deaf59311fcb08c9d4f75d7ad4991f81be6476d5 |
| non-null-assertion | non-null-assertion | true | 0 | a4369051792fda8d9e44e2b74d356d5f09d3add1110f4e6647b183149469bc25 |
| ts-ignore | ts-ignore | true | 0 | 4bb747cda089543d407d13a4ac919cab31f00e41a41f893eb4b13211633f8544 |
| ts-expect-error | ts-expect-error | true | 0 | db4a8951ddba0070d3904ce82c5ec44e89e31f3aae0a50009d1f7cc49788de24 |
| unsafe-double-cast | unsafe-double-cast | true | 0 | 248c4d53eaaf4c9e39d8170c4cb1716559d59b256e53803508dafb5ce2a6ae89 |
| clean-baseline | clean-baseline | false | 0 | bcb39363801fee5095a2396a14a714ec586d21af7a8a09b6b1343d4ad466ccf4 |
| type-error-control | baseline-type-error-control | false | 1 | f43e121dfde93791cd2280ab23f96dad0b71bd134c46b6ca46dae78f846e3490 |

Pre-declared hard constraints `HC-1`–`HC-6` and decision criteria `DC-1`–`DC-9` are in
the fixture and section 1/2 of the analysis page; the fixture freezes them before
candidate measurement and appends the observed matrix/decision after measurement.

## Exact provisioning, metadata and supply-chain records

### Registry metadata commands

```sh
npm config get registry   # https://registry.npmjs.org/
for spec in \
  "@biomejs/biome@2.6.11" "@biomejs/cli-darwin-arm64@2.6.11" \
  "oxlint@1.98.0" "@oxlint/binding-darwin-arm64@1.98.0" \
  "oxlint-tsgolint@7.1.2000" "@oxlint-tsgolint/darwin-arm64@7.1.2000" \
  "eslint@10.17.0" "typescript-eslint@8.76.0" \
  "@typescript-eslint/parser@8.76.0" "@typescript-eslint/eslint-plugin@8.76.0" \
  "typescript@6.0.3" "@types/node@24.19.5"; do
  npm view "$spec" version license engines dependencies peerDependencies \
    peerDependenciesMeta optionalDependencies dist repository maintainers time --json
done
```

Observed metadata (all values captured from the registry on 2026-12-20; full
closure lists/resolved versions are in the fixture `provisioning.*.closure_packages`):

| Package@version | Arm | License | Engines node | Deps | Opt deps | Integrity | shasum | Tarball | Unpacked / files | Signatures/attestation | Repository |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| @biomejs/biome@2.6.11 | biome | MIT OR Apache-2.0 | >=14.21.3 | 0 | 10 | sha512-wq+B0OXvf8+cCQZmkkxA86PGQnzoDnfi5H3fKGMxVSR01eM9ujMHddkTbxGjt1uiUey/H7R6+7NJo7Z6HMY3uA== | 9763f4347ded3115a1bd33b4f5b8c27d9c4bd636 | https://registry.npmjs.org/@biomejs/biome/-/biome-2.6.11.tgz | 1,223,908 B / 19 files | 2 sig; attest=https://slsa.dev/provenance/v1 | git+https://github.com/biomejs/biome.git |
| @biomejs/cli-darwin-arm64@2.6.11 | biome | MIT OR Apache-2.0 | >=14.21.3 | 0 | 0 | sha512-KV5LzZDTg3ti8L8nWimjpZpPqBLAnJAH5bRJoBJV7NxIsXWqO1c9/eyI69xNwykuyquo1s/7I/6AY1FjY/BiuQ== | 50479c99d99e578da8f24fc6a56ba220cec1044f | https://registry.npmjs.org/@biomejs/cli-darwin-arm64/-/cli-darwin-arm64-2.6.11.tgz | 76,727,346 B / 3 files | 2 sig; attest=https://slsa.dev/provenance/v1 | git+https://github.com/biomejs/biome.git |
| oxlint@1.98.0 | oxlint-fast | MIT | ^20.19.0 \|\| >=22.12.0 | 0 | 19 | sha512-k/3NgYWuZy5u6bTZ0vM5Wp3lFF31iu5fiUZ5VCLE6YtwOigHNg9+KNZpVTVpV5uhwloUAcwrbB5D+xpYmJ+aiQ== | feaadb1b6dd4853c0bae7700c52012d6aa53161c | https://registry.npmjs.org/oxlint/-/oxlint-1.98.0.tgz | 2,450,761 B / 18 files | 2 sig; attest=https://slsa.dev/provenance/v1 | git+https://github.com/oxc-project/oxc |
| @oxlint/binding-darwin-arm64@1.98.0 | oxlint-fast | MIT | ^20.19.0 \|\| >=22.12.0 | 0 | 0 | sha512-1BJPex6tudFE8Y6vsW8U1Iq3xBY1IjuNPpzd8oCfjAfuhiUkjcQibNgHcxZSNiex8dnaw8rr7XetxlbMIp+jQQ== | 504d998716e14dbf851a3b1c1b375c0e202501ce | https://registry.npmjs.org/@oxlint/binding-darwin-arm64/-/binding-darwin-arm64-1.98.0.tgz | 13,473,784 B / 3 files | 2 sig; attest=https://slsa.dev/provenance/v1 | git+https://github.com/oxc-project/oxc.git |
| oxlint-tsgolint@7.1.2000 | oxlint-typeaware | MIT | not declared | 0 | 6 | sha512-68l34ESlIXFn0JtCinOxbQbGQLBUW26FNXMzyNFjNdpRdHcKGuWF9hbalDC5qaZyc9X1O4Uo3pIQj76GUJIHaA== | 017bdf32930b49afc6e78b9c833ede526ad4a6c9 | https://registry.npmjs.org/oxlint-tsgolint/-/oxlint-tsgolint-7.1.2000.tgz | 16,213 B / 4 files | 2 sig; attest=https://slsa.dev/provenance/v1 | github:oxc-project/tsgolint |
| @oxlint-tsgolint/darwin-arm64@7.1.2000 | oxlint-typeaware | MIT | not declared | 0 | 0 | sha512-9HsBJhnfuM/om/Dv6Slh1YQI0zNQ5JWEMqyD3/FhhefyCJRgY6UM1mYy1yRU27nE14ZGtkEN3dA8aRSRjYcikw== | 2fe5c4cbcb1ec8850b6ed33cdf20c452a511b83c | https://registry.npmjs.org/@oxlint-tsgolint/darwin-arm64/-/darwin-arm64-7.1.2000.tgz | 22,356,893 B / 3 files | 2 sig; attest=https://slsa.dev/provenance/v1 | github:oxc-project/tsgolint |
| @types/node@24.19.5 | oxlint-typeaware (temp harness) | MIT | not declared | 1 | 0 | sha512-ec/rFZqAUZi/EC7ULlCz+5PA1LhVyJRuKosNWxIwxqmTBl2s3HrNfHePxJboPKzzjPl4POoSp1b0bSyrjz2sRQ== | 9d59aaf848a35c38390f90ea1530fdca328af174 | https://registry.npmjs.org/@types/node/-/node-24.19.5.tgz | 2,615,177 B / 88 files | 2 sig; attest=none observed | https://github.com/DefinitelyTyped/DefinitelyTyped.git |
| eslint@10.17.0 | eslint-typescript | MIT | ^20.19.0 \|\| ^22.13.0 \|\| >=24 | 30 | 0 | sha512-R1P81bAAOJ6qFbOHejCVcrTNSYJkXGLeCbl5Uv6nCUmJwZ5VhCMp/69aFerVxFLe2hfD14vudMFsI9JeLmoMgQ== | f5b1a41ed173da12a395dc714e2b647f302a425a | https://registry.npmjs.org/eslint/-/eslint-10.17.0.tgz | 2,990,121 B / 423 files | 2 sig; attest=none observed | git+https://github.com/eslint/eslint.git |
| typescript-eslint@8.76.0 | eslint-typescript | MIT | ^18.18.0 \|\| ^20.9.0 \|\| >=21.1.0 | 4 | 0 | sha512-PWauS8t9tmFysH7JwtWPnRc7Pw2B+b8v6YvqCJJFu4q6Sl5j42yIU3eCopRdEuH+H6O19G9esYBn0A1Xlcbq0g== | c46e1f3a0ac673e904b0f2d7ed4ea3313f29820b | https://registry.npmjs.org/typescript-eslint/-/typescript-eslint-8.76.0.tgz | 42,785 B / 13 files | 2 sig; attest=https://slsa.dev/provenance/v1 | https://github.com/typescript-eslint/typescript-eslint.git |
| @typescript-eslint/parser@8.76.0 | eslint-typescript | MIT | ^18.18.0 \|\| ^20.9.0 \|\| >=21.1.0 | 5 | 0 | sha512-3eGOjslPhz/9Z+UMVI7G/4zPc1PseTX6OufRtD9kdEOyTLNgisAAMFs/3AdMUHzigs+Cdnqz74CsOKJcSouk6g== | a4f0caf854c169eb84229986c6d6e9d9d2d93b7c | https://registry.npmjs.org/@typescript-eslint/parser/-/parser-8.76.0.tgz | 16,773 B / 7 files | 2 sig; attest=https://slsa.dev/provenance/v1 | https://github.com/typescript-eslint/typescript-eslint.git |
| @typescript-eslint/eslint-plugin@8.76.0 | eslint-typescript | MIT | ^18.18.0 \|\| ^20.9.0 \|\| >=21.1.0 | 8 | 0 | sha512-zZlTnZBaPtAuFcbFsFjUU5DcAj47rn4YH6I1gmIt9KqWYwsSjVDM6Sw/HlahpynfX/a2tTu3ybRCqUeuLMWS2g== | 7978bc7c121910c774cd2dee4c7d437688cd3fd8 | https://registry.npmjs.org/@typescript-eslint/eslint-plugin/-/eslint-plugin-8.76.0.tgz | 2,123,155 B / 484 files | 2 sig; attest=https://slsa.dev/provenance/v1 | https://github.com/typescript-eslint/typescript-eslint.git |
| typescript@6.0.3 | eslint-typescript (temp harness) | Apache-2.0 | >=14.17 | 0 | 0 | sha512-y2TvuxSZPDyQakkFRPZHKFm+KKVqIisdg9/CZwm9ftvKXLP8NRWj38/ODjNbr43SsoXqNuAisEf1GdCxqWcdBw== | 90251dc007916e972786cb94d74d15b185577d21 | https://registry.npmjs.org/typescript/-/typescript-6.0.3.tgz | 24,346,827 B / 140 files | 1 sig; attest=none observed | git+https://github.com/microsoft/TypeScript.git |

### Isolated temp provisioning commands (exact form; all under `$WORK/spec-0210-work`)

```sh
WORK=/private/var/folders/4y/djb3lgn91gl9t5hxytq19y600000gn/T/spec-0210-work
(cd "$WORK/prov-biome" && npm install --ignore-scripts --no-audit --no-fund --save-exact @biomejs/biome@2.6.11)
(cd "$WORK/prov-oxlint" && npm install --ignore-scripts --no-audit --no-fund --save-exact oxlint@1.98.0)
(cd "$WORK/prov-oxlint-typeaware" && npm install --ignore-scripts --no-audit --no-fund --save-exact oxlint@1.98.0 oxlint-tsgolint@7.1.2000)
(cd "$WORK/prov-oxlint-typeaware" && npm install --ignore-scripts --no-audit --no-fund --save-exact @types/node@24.19.5)
(cd "$WORK/prov-eslint" && npm install --ignore-scripts --no-audit --no-fund --save-exact eslint@10.17.0 typescript-eslint@8.76.0 typescript@6.0.3)
(cd "$WORK/prov-eslint" && npm install --ignore-scripts --no-audit --no-fund --save-exact @types/node@24.19.5)
for d in prov-biome prov-oxlint prov-oxlint-typeaware prov-eslint; do (cd "$WORK/$d" && npm audit --json); done
```

Each directory had `npm init -y` first. `typescript@6.0.3` was needed only because
`typescript-eslint@8.76.0` declares `peerDependencies.typescript: ">=4.8.4 <6.1.0"`,
excluding the repository's `typescript@7.0.2`; `@types/node@24.19.5` is the same
version as the repository devDependency, installed in temp copies so `tsconfig.json`
`types`:`["node"]` resolves. All candidate install commands used `--ignore-scripts`.

### Installed closure / footprint / audit summary

| Provisioning dir | Lockfile SHA-256 | Lock entries excl. root | Installed node_modules | License distribution | Missing license/integrity/install-scripts | Nested entries | npm audit vulnerabilities |
| --- | --- | --- | --- | --- | --- | --- | --- |
| prov-biome | ab7f288a6a84a0c6f1ce0a65961c5a21aa314bde7aa024a605e715330ae84600 | 11 | 77,952,930 B / 24 files | MIT OR Apache-2.0: 11 | 0/0/0 | 0 | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} |
| prov-oxlint | fb06559b7d7166734790bcc596649d3146a60e2e5307dff3cc49b65bdc042c3e | 20 | 15,926,994 B / 23 files | MIT: 20 | 0/0/0 | 0 | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} |
| prov-oxlint-typeaware | 868fed12d32d248c32a0e92e8cfacca1a3781f39ce34a5d808bf9621c17b39fd | 29 | 41,033,688 B / 153 files | MIT: 29 | 0/0/0 | 0 | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} |
| prov-eslint | eb89c8895218d22461493953b90dd2beebf19675570c8947a142b720f77e6cd1 | 97 | 44,302,375 B / 2748 files | MIT: 71, Apache-2.0: 13, BlueOak-1.0.0: 2, BSD-2-Clause: 5, BSD-3-Clause: 1, ISC: 5 | 0/0/0 | 4 | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} |

All closure entries have integrity and license metadata; 0 install-script entries
in every provisioning lockfile. `npm audit --json` reported all categories 0 in
each dir (metadata observation, not a security-clean or SBOM claim). Registry
signatures were observed in registry metadata for every listed package; SLSA
provenance v1 attestations were observed for Biome/Oxlint/tsgolint/typescript-eslint
packages (not for ESLint, TypeScript or @types/node); full per-package fields are in
the fixture/table. None were independently verified with a signing/attestation tool.

## Exact evaluation commands and temp input preparation

### Temp input copies

```sh
# seeded fixture (7 case .ts files + harness package.json + tsconfig.json), embedded in fixture.seeded_cases/harness_configs
# corpus copy: byte-identical copy of repository src/**/*.ts + tsconfig.json + package.json;
# verified each file SHA-256 against repository corpus digests before/after runs.
cp -R "$REPO/src" "$WORK/prov-eslint/corpus/src"
cp "$REPO/tsconfig.json" "$WORK/prov-eslint/corpus/tsconfig.json"
cp "$REPO/package.json" "$WORK/prov-eslint/corpus/package.json"
```

ESLint 10 flat config sets the config directory as base path and ignores files
outside it (`File ignored because outside of base path` observed when passing
`$WORK/seeded`), so copies were placed under `$WORK/prov-eslint/` and
`$WORK/prov-oxlint-typeaware/`; hashes matched repository files. Exact
`eslint.config.mjs`, `eslint.type-aware.config.mjs`, seeded `package.json` and
seeded `tsconfig.json` contents are embedded under `harness_configs` in the fixture.

### Declared lint/check commands used (always lint-only; no `--write`/`--fix`)

- **Biome:** `biome lint --colors=off --reporter=json --error-on-warnings --only=suspicious/noExplicitAny --only=style/noNonNullAssertion --only=suspicious/noTsIgnore --only=nursery/noUnsafeTypeAssertion <temp-copy>` (run from `$WORK/prov-biome`; default recommended-only and `biome check` were measured separately).
- **Oxlint fast:** `oxlint -A all -f json -D typescript/no-explicit-any -D typescript/no-non-null-assertion -D typescript/ban-ts-comment -D typescript/no-unsafe-type-assertion <temp-copy>` (cwd `$WORK/prov-oxlint`).
- **Oxlint type-aware:** `oxlint --type-aware -A all -f json -D typescript/no-explicit-any -D typescript/no-non-null-assertion -D typescript/ban-ts-comment -D typescript/no-unsafe-type-assertion <relative-temp-copy>` (cwd `$WORK/prov-oxlint-typeaware`, tsconfig present).
- **ESLint non-type-aware:** `eslint -c eslint.config.mjs --no-config-lookup -f json <relative-temp-copy>` (cwd `$WORK/prov-eslint`).
- **ESLint type-aware:** `eslint -c eslint.type-aware.config.mjs --no-config-lookup -f json <relative-temp-copy>` (cwd `$WORK/prov-eslint`, `projectService: true`).
- **Baseline tsc (per seeded case):** `./node_modules/.bin/tsc --ignoreConfig --noEmit --strict --target ES2024 --module NodeNext --moduleResolution NodeNext --verbatimModuleSyntax --noUncheckedIndexedAccess --exactOptionalPropertyTypes --erasableSyntaxOnly --noImplicitOverride --noFallthroughCasesInSwitch --allowImportingTsExtensions <seeded-case.ts>` from repo root; **corpus:** `./node_modules/.bin/tsc --noEmit` (`typescript@7.0.2`, tsconfig include `src/**/*.ts`).
- **Clean/violation single-file exit probes:** each candidate command above was run on `fixture-seeded/clean-baseline.ts` and `fixture-seeded/explicit-any.ts` or `unsafe-double-cast.ts`; results below. No auto-fix/format flag was ever passed.
- **Biome check (read-only separate observation):** `biome check --colors=off --reporter=json <fixture-seeded>`; no `--write`.

### Offline / determinism / no-write checks

```sh
# post-install offline run (all candidate commands, isolated HOME/XDG_CACHE_HOME/XDG_CONFIG_HOME/TMPDIR):
env HOME="$WORK/isolated-home" XDG_CACHE_HOME="$WORK/isolated-home/.cache" \
  XDG_CONFIG_HOME="$WORK/isolated-home/.config" TMPDIR="$WORK/isolated-tmp" \
  npm_config_offline=true HTTP_PROXY=http://127.0.0.1:9 HTTPS_PROXY=http://127.0.0.1:9 \
  ALL_PROXY=http://127.0.0.1:9 \
  sandbox-exec -p '(version 1)(allow default)(deny network*)' <candidate-command>
# repeated-run determinism: run each candidate command twice on fixture-seeded and compare
# normalized diagnostics (excluding duration/start_time fields) and exit codes.
# no-write verification: SHA-256 all seeded/corpus copy files before/after all candidate runs;
# checked byte-identical; Biome JSON summary changed:0; no --write/--fix used.
```

## Seeded fixture results (observations)

Seeded findings by case (order: `explicit-any, non-null-assertion, ts-ignore, ts-expect-error, unsafe-double-cast, clean-baseline, type-error-control`):

| Arm | Findings per case | Detected categories | TP | FN | FP | Missed categories | Seeded exit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| biome | 1 / 1 / 1 / 0 / 2 / 0 / 0 | 4/5 | 4 | 1 | 0 | ts-expect-error | 1 |
| oxlint-fast | 1 / 1 / 1 / 1 / 0 / 0 / 0 | 4/5 | 4 | 1 | 0 | unsafe-double-cast | 1 |
| oxlint-typeaware | 1 / 1 / 1 / 1 / 1 / 0 / 0 | 5/5 | 5 | 0 | 0 | none | 1 |
| eslint-typescript | 1 / 1 / 1 / 1 / 0 / 0 / 0 | 4/5 | 4 | 1 | 0 | unsafe-double-cast | 1 |
| eslint-typescript-typeaware | 1 / 1 / 1 / 1 / 1 / 0 / 0 | 5/5 | 5 | 0 | 0 | none | 1 |

Baseline `tsc@7.0.2` seeded exits: {"explicit-any":0,"non-null-assertion":0,"ts-ignore":0,"ts-expect-error":0,"unsafe-double-cast":0,"clean-baseline":0,"type-error-control":1}.
`tsc` exited 0 for all escape-hatch cases and clean baseline, and exited 1 with
`TS2322` only for `type-error-control`. Manual review convention covers 5/5
categories by policy, not as an executable/measured detector.

- Biome: `noExplicitAny` 1, `noNonNullAssertion` 1, `noTsIgnore` 1, `noUnsafeTypeAssertion` 2 on the double cast; `@ts-expect-error` 0 (no rule); clean/type-error controls 0. Default recommended lint produced only the 3 warning categories (no unsafe cast, no `@ts-expect-error`); `--error-on-warnings` was required for nonzero warning exit.
- Oxlint fast: `no-explicit-any` 1, `no-non-null-assertion` 1, `ban-ts-comment` 2 (`@ts-ignore` and undescribed `@ts-expect-error`), unsafe double cast 0; default correctness mode produced 0 seeded diagnostics before explicit `-A all -D` rules.
- Oxlint type-aware: all five violation categories 1 each (including `typescript(no-unsafe-type-assertion)` on the double cast), controls 0.
- ESLint non-type-aware: `no-explicit-any` 1, `no-non-null-assertion` 1, `ban-ts-comment` 2, unsafe double cast 0; controls 0.
- ESLint type-aware: all five categories 1 each (including `@typescript-eslint/no-unsafe-type-assertion`), controls 0.

## Evaluation-baseline strict-TypeScript corpus results (38 files at `d5a10f6`)

| Arm | Files scanned | Findings total | Findings by rule | Files with findings | Corpus exit |
| --- | --- | --- | --- | --- | --- |
| biome | 38 | 122 | lint/nursery/noUnsafeTypeAssertion × 122 | 12 | 1 |
| oxlint-fast | 38 | 0 | none | 0 | 0 |
| oxlint-typeaware | 38 | 84 | typescript(no-unsafe-type-assertion) × 84 | 12 | 1 |
| eslint-typescript | 38 | 0 | none | 0 | 0 |
| eslint-typescript-typeaware | 38 | 84 | @typescript-eslint/no-unsafe-type-assertion × 84 | 12 | 1 |

`src/**/*.ts` corpus file digests and aggregate are frozen evaluation-baseline
records in the fixture; later slices such as SPEC-0207 add `src/kernel/contracts/markdown.test.ts`
(and SPEC-0208/0209 add/change modules), so the model-free test validates record
integrity and path existence rather than current-tree equality. Zero findings on the
evaluation-baseline corpus for baseline
`tsc`, fast Oxlint and non-type-aware ESLint. `biome` and both type-aware arms
report only assertion-rule findings (no explicit-any, non-null or ts-comment
comments found in the evaluation-baseline src). Per-file counts are in the fixture
`evaluation_matrix.corpus.*.findings_by_file`.

**Biome per-file (122 total, all `lint/nursery/noUnsafeTypeAssertion`):**
`src/capabilities/evidence/context.ts` 38; `src/capabilities/evidence/store.ts` 16; `src/capabilities/evidence/tdd-signature.ts` 4; `src/capabilities/exploration/experiment-contract.ts` 13; `src/capabilities/profiles/activation/apply-plan.ts` 1; `src/capabilities/profiles/activation/contracts/backup.ts` 4; `src/capabilities/profiles/activation/contracts/journal.ts` 13; `src/capabilities/profiles/activation/contracts/lock.ts` 5; `src/capabilities/profiles/activation/contracts/receipt.ts` 20; `src/capabilities/profiles/discovery.ts` 3; `src/capabilities/profiles/first-run.ts` 3; `src/capabilities/profiles/resolver.ts` 2.

**Oxlint type-aware and ESLint type-aware (identical 84-line set, all narrowing assertions):**
`src/capabilities/evidence/context.ts` 26; `src/capabilities/evidence/store.ts` 7; `src/capabilities/evidence/tdd-signature.ts` 4; `src/capabilities/exploration/experiment-contract.ts` 1; `src/capabilities/profiles/activation/apply-plan.ts` 1; `src/capabilities/profiles/activation/contracts/backup.ts` 4; `src/capabilities/profiles/activation/contracts/journal.ts` 13; `src/capabilities/profiles/activation/contracts/lock.ts` 5; `src/capabilities/profiles/activation/contracts/receipt.ts` 20; `src/capabilities/profiles/discovery.ts` 1; `src/capabilities/profiles/first-run.ts` 1; `src/capabilities/profiles/resolver.ts` 1.

Examples / classification:

| Arm | Location | Observed source meaning |
| --- | --- | --- |
| Biome | src/capabilities/evidence/context.ts:1614 | `resolution: null as PredicateResolution \| null` (annotation-like, Biome-only) |
| Biome | src/capabilities/evidence/context.ts:1623 | `affectedRuns: [] as string[]` (annotation-like, Biome-only) |
| Biome | src/capabilities/evidence/context.ts:371 | `raw as unknown as Record<string, unknown>` (double cast, 2 Biome diagnostics) |
| Oxlint TA / ESLint TA | src/capabilities/evidence/context.ts:371 | `raw as unknown as Record<string, unknown>` (one narrowing assertion diagnostic) |
| Oxlint TA / ESLint TA | src/capabilities/evidence/tdd-signature.ts:93 | decoded JSON narrowing assertion (`JSON.parse(line) as TranscriptEvent`; the file has four ` as ` assertions at lines 59, 93, 109, 123 matching its 4 findings) |
| Oxlint TA / ESLint TA | src/capabilities/profiles/activation/contracts/receipt.ts (20 findings) | narrowing union/object assertions in activation receipt validation |

- All 84 type-aware findings are pre-existing narrowing type assertions (e.g.
  decoded JSON/unknown narrowed with `as`); under `typescript-migration-rules.md`
  §3 ("do not add ... `as` type-assertion escape hatches") they are genuine
  existing convention violations/escape-hatch debt, **not false positives** of the
  rule. They would need triage/cleanup or an explicit baseline policy before a
  mandatory gate.
- Biome's wider `noUnsafeTypeAssertion` reports 122 assertion tokens, 38 more than
  the 84 narrowing findings; the extra set includes 6 annotation-like assertions
  (`null as T | null`, `[] as string[]`) and 32 other non-narrowing assertions.
  Under a blanket no-`as` convention they are policy findings; as an "unsafe cast"
  rule they are noisy/false-positive sources and the rule is nursery/experimental.
- Both rule sets produced 0 findings on seeded clean/negative controls.

## Behavior, determinism and offline results

- **Lint-only / no auto-fix / no formatting rewrite:** no command passed
  `--write`/`--fix`; all seeded and corpus copy hashes were byte-identical before
  and after all runs (and matched repository corpus hashes before runs); Biome JSON
  summary `changed: 0`. Separate read-only `biome check` on the 9-file seeded
  fixture directory reported **9 format diagnostics** (plus 3 lint warnings, 0
  errors besides format) while `biome lint` reported no formatting and changed
  nothing; adoption would need to invoke `biome lint` only.
- **Deterministic repeat runs:** 2 runs each, normalized diagnostics SHA-256:
  - `biome`: `6085dcc4281dcd2a100ca02f501c0de8a43bbd806ae5d43496d4ec736b5ec6f9`
  - `oxlint-fast`: `62affda70a2dafac2dc2d3c8c2c1d8f616e1f6d9b32d0ff801dca68fb37e398c`
  - `oxlint-typeaware`: `1b4afd3b3d54282525245a2adb888a706dddc700db0c7aaa3245fa804549d3f6`
  - `eslint-typescript`: `dd5bf29f1337c66e414f47decb1f4b670c57319409a35f1178a682da39135762`
  - `eslint-typescript-typeaware`: `86843219001b13ce97610e75edfe0262c39999e7664764c8a7feca9ec21ee81b`
  (all identical across repeats).
- **Exit semantics:** clean-baseline single file returned 0 for every candidate.
  Violation-invoking commands returned 1 for all candidates with declared error
  settings; Biome default warning-only violation returned 0 and requires
  `--error-on-warnings` (nursery-rule violation alone returned 1). Baseline tsc
  returned 0 for escape cases, 1 for `type-error-control`. Corpus exits match the
  findings **above** (0 for fast/empty findings, 1 where findings exist).
- **Offline after install:** all five candidate commands ran under
  `sandbox-exec ... (deny network*)` with `npm_config_offline=true` and blackhole
  proxies; exits and diagnostic counts matched online exactly (Biome 5, Oxlint fast
  4, Oxlint type-aware 5, ESLint 4, ESLint type-aware 5 on seeded fixture). This is
  a macOS sandbox observation, not a cross-platform sandbox proof.

## Bounded timing samples (7 per scenario; raw ms)

Method: temporary Node runner `$WORK/measure/timer.mjs` (not committed) using
`spawnSync` with `performance.now()`, one fresh process per sample, isolated HOME/
XDG/TMPDIR, `NO_COLOR=1`, `LC_ALL=C`, `TZ=UTC`, cwd as listed above; single host
macOS arm64, Node `v24.22.3`, npm `11.19.1`. Includes Node/process startup;
first sample outliers reflect cold host/loader noise. Raw samples are recorded
verbatim; no p95/statistical-significance/threshold/portable performance claim.

| Scenario | Raw samples (ms) | Min | Median | Max | Exits |
| --- | --- | --- | --- | --- | --- |
| baseline-tsc-corpus | 414.775, 120.126, 123.427, 136.488, 123.902, 131.949, 134.534 | 120.126 | 131.949 | 414.775 | 0 |
| biome-seeded | 120.812, 45.274, 45.743, 44.686, 44.073, 43.285, 43.671 | 43.285 | 44.686 | 120.812 | 1 |
| biome-corpus | 86.516, 59.764, 59.104, 60.368, 58.911, 62.83, 61.732 | 58.911 | 60.368 | 86.516 | 1 |
| oxlint-fast-seeded | 83.083, 41.562, 43.038, 37.565, 41.661, 42.535, 43.503 | 37.565 | 42.535 | 83.083 | 1 |
| oxlint-fast-corpus | 74.052, 46.848, 44.028, 46.091, 46.213, 46.423, 45.748 | 44.028 | 46.213 | 74.052 | 0 |
| oxlint-typeaware-seeded | 179.611, 85.144, 91.171, 91.207, 89.284, 89.831, 98.885 | 85.144 | 91.171 | 179.611 | 1 |
| oxlint-typeaware-corpus | 120.612, 95.685, 107.401, 108.379, 104.459, 107.855, 108.379 | 95.685 | 107.855 | 120.612 | 1 |
| eslint-typescript-seeded | 498.829, 228.793, 210.446, 210.011, 215.861, 223.926, 220.064 | 210.011 | 220.064 | 498.829 | 1 |
| eslint-typescript-corpus | 750.274, 704.935, 701.958, 693.978, 681.467, 681.335, 671.253 | 671.253 | 693.978 | 750.274 | 0 |
| eslint-typescript-typeaware-seeded | 447.625, 407.062, 418.818, 418.709, 463.802, 396.435, 405.493 | 396.435 | 418.709 | 463.802 | 1 |
| eslint-typescript-typeaware-corpus | 980.398, 939.12, 935.987, 939.626, 940.352, 927.818, 928.136 | 927.818 | 939.12 | 980.398 | 1 |

## Cleanup and read-only scope confirmation

- Temp work root `/private/var/folders/4y/djb3lgn91gl9t5hxytq19y600000gn/T/spec-0210-work` was removed with `rm -rf` after
  capture; the model-free test asserts the fixture-recorded temp dirs are absent.
- At evaluation time no repository file outside the five declared SPEC-0210 files
  changed; the fixture records the evaluation-baseline input/corpus digests at
  `d5a10f6`, and the model-free test now validates those records' integrity, path
  existence and live no-candidate-adoption facts (no candidate
  dependency/config/script/CI/boundary leak and no candidate config or
  `node_modules` package in the repo) without asserting current-tree byte equality
  after later approved slices.
- No adoption/config/CI/source/schema/policy/history/ADR edit, no tag/push, no paid
  or model draw.

## Declared gate results and final verification record

Run from the worktree root on this commit's tree (Node v24.22.3, local offline-installed
dependencies):

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/static-analysis-evaluation.test.mjs` | exit 0 — tests 6, pass 6, fail 0, duration_ms 47.37 first run / 67.03 post-commit rerun |
| `node --test scripts/lib/*.test.mjs` | exit 0 — tests 729, pass 729, fail 0, duration_ms 77406.97 |
| `node --test scripts/lib/evals/*.test.mjs` | exit 0 — tests 575, pass 575, fail 0, duration_ms 9304.37 |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | exit 0 — tests 90, pass 90, fail 0, duration_ms 1257.78 |
| `npx tsc --noEmit` | exit 0 (no diagnostics) |
| `npm run --silent boundaries` | exit 0 — 162 modules, 524 dependencies cruised, no dependency violations |
| `node scripts/check-docs-assurance.mjs` | exit 0 — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings |
| `node scripts/check-capability-transparency.mjs` | exit 0 — 6 documents checked |
| `node scripts/check-catalog.mjs` | exit 0 — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings |
| `node scripts/check-evidence.mjs` | exit 0 — 6 documents, 0 errors, 0 warnings; detector cf2e2e319d975a5b; local store |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — Scanned 18 SKILL.md across 1 roots; All clear |
| `node scripts/eval.mjs check --root skills` | exit 0 — Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged; No findings (pre-existing unverified-target warnings) |
| pipeline `lint` (validate-skills + npm ci + boundaries) | exit 0 — wall 3.386 s |
| pipeline `selftest` (eval check + evals/lib/bootstrap tests + sensor parity + check-evidence) | exit 0 — wall 1:34.64; includes 575/575 evals, 729/729 lib, 90/90 bootstrap tests, sensor parity 2/2 |
| `git diff --check` / `git diff --check HEAD~1` | exit 0 |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md --base HEAD~1` | exit 0 — `ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0210-static-analysis-lint-tooling-evaluation/docs/specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md — contract holds` |
| `git diff --name-only HEAD~1` | exactly the five declared files: `docs/analysis/architecture/static-analysis-evaluation.md`, `docs/analysis/architecture/static-analysis-fixtures.json`, `docs/evals/static-analysis-evaluation.md`, `docs/specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md`, `scripts/lib/static-analysis-evaluation.test.mjs` |
| `git status --short` | empty (clean worktree after commit) |

## Limitations and honest unknowns

- Single host/platform (macOS 27.2.1 arm64 / Apple M4 Max / Node 24.22.3) and 7
  timing samples per scenario; no Linux or Windows local run, no CI runner timing,
  no p95/memory-peak claim. CI workflow (`ubuntu-24.04`, Node 24) was inspected for
  repo-unchanged facts only. Windows remains unclaimed.
- Registry metadata/audit were observed at one time/download; signatures and
  attestations were observed as metadata, not verified with signing/PKI/SBOM tool;
  `npm audit` 0 is not a clean bill of health. Temp `typescript@6.0.3` was required
  by typescript-eslint peer range and is not a recommendation to add a second
  TypeScript version; type-aware Oxlint's optional `oxlint-tsgolint` native binary
  and platform binding were evaluated as an explicit arm.
- Corpus findings are convention violations found on existing source, not a
  measured production false-positive rate; triage/waivers are unperformed and
  human-gated. No semantic/SOLID/security/coverage/mutation/behavioural claim and no
  paid/model/network-at-validation draw was made beyond isolated registry/install/
  audit and offline post-install verification. Temp artifacts were removed.
