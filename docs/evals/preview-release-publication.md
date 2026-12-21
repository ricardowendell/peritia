# Preview release publication record (V2.31.0 / v1.1.0-preview.1)

Post-publication evidence recorded 2026-12-21. The pre-publication measurements and
limits in [`preview-release-readiness.md`](preview-release-readiness.md) remain
historical candidate evidence and are not rewritten. This page records the actual
human-approved tagged workflow run, published GitHub Release and downloaded-asset
verification.

## Release identity and workflow history

- V2.31.0 closure subject: `741a9102bd10c6d576c027cdf5914465eaa43032`.
- Initial tag push for `v1.1.0-preview.1` triggered release run
  [50843009212](https://github.com/ricardowendell/peritia/actions/runs/50843009212),
  which failed before draft upload because `.github/workflows/release.yml` did not
  install the pinned runtime dependency closure. No draft or published Release was
  created by that failed run.
- `SPEC-0221` (TASK-247) fixed the workflow in commit
  `601364b` (`fix(release): install pinned runtime dependency closure in release workflow`)
  and bookkeeping `6c9defb` (`chore(specs): record SPEC-0221 release workflow fix`),
  adding one `npm ci --ignore-scripts --no-audit --no-fund` step after
  `actions/setup-node` and before tag validation/archive build, with presence/order
  and negative mutation tests.
- With explicit human authorization, `main` was pushed to `6c9defb` and the tag was
  recreated at that commit. Annotated tag object
  `101ef2b89df69e12f9c530efa479eb2aabd6ece9` dereferences to
  `6c9defb43874261be959be1914c39431f51b3311`.
- Post-fix main CI: [skills run 50853182343](https://github.com/ricardowendell/peritia/actions/runs/50853182343)
  on `6c9defb` completed `success` (`static`, `tests`, `release` and aggregate
  `validate` all succeeded).
- Tag release workflow: [release run 50853208742](https://github.com/ricardowendell/peritia/actions/runs/50853208742)
  on `v1.1.0-preview.1` / `6c9defb` completed `success`: install, tag/package/
  CHANGELOG validation, deterministic build, verification/security/consumer smoke,
  and draft upload.

## Published release and assets

- Release: <https://github.com/ricardowendell/peritia/releases/tag/v1.1.0-preview.1>
- Title: `Peritia v1.1.0-preview.1`; tag `v1.1.0-preview.1`; target `main`.
- Published 2026-12-21T17:08:18Z; `draft: false`, `prerelease: true`. It was marked
  as a pre-release so it does not replace the stable "Latest" release.
- Assets:

| Asset | Bytes | SHA-256 |
| --- | ---: | --- |
| `peritia-v1.1.0-preview.1.tar.gz` | 703,605 | `638068a3ab882c2846460d2b4f47477e97e9497d9ab8ed27a4fc3efc240b9321` |
| `peritia-v1.1.0-preview.1.tar.gz.sha256` | 98 | `d073d986f17b1a06ad885b2c5394e4d24a36346e6d3a5d603a5e18a180306245` |

The checksum file contains:

```text
638068a3ab882c2846460d2b4f47477e97e9497d9ab8ed27a4fc3efc240b9321  peritia-v1.1.0-preview.1.tar.gz
```

## Verified published artifact

- Downloaded the published draft assets with `gh release download`; the downloaded
  archive verified against its `.sha256` (`shasum -a 256 -c` → `OK`).
- `node scripts/release-archive.mjs verify --archive <download> --tag v1.1.0-preview.1 --json`
  returned `ok: true`, `source: { tag: "v1.1.0-preview.1", commit: "6c9defb43874261be959be1914c39431f51b3311", validated: true }`,
  SHA-256 `638068a3ab882c2846460d2b4f47477e97e9497d9ab8ed27a4fc3efc240b9321`,
  269 entries, findings `[]`.
- `node scripts/check-consumer-smoke.mjs --archive <download> --json` passed all
  **17** checks with findings `[]`, `isolatedHomeUnchanged: true`, `cleaned: true`,
  `keptWorkspace: null`.
- The downloaded archive from the published release was checksum-verified again
  (`OK`). The pre-existing annotated `v1.0.0` tag was untouched at commit
  `88f517ce3a8fcf4a219235fd30a2f37d3640b385`.

## Distinction from untagged candidate measurements

- The pre-publication C/E measurements recorded 703,565 bytes and SHA-256
  `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e` for the
  untagged local candidate (269 manifest/270 tar entries). They remain historical
  candidate evidence in [`preview-release-readiness.md`](preview-release-readiness.md).
- The tagged workflow artifact is 703,605 bytes and SHA-256
  `638068a3ab882c2846460d2b4f47477e97e9497d9ab8ed27a4fc3efc240b9321`: its manifest
  records the validated tag and commit identity, so its bytes differ as expected.
  Neither measurement is substituted for the other.

## Limits

This record verifies the published GitHub Release assets and checksum as observed on
2026-12-21. It is not a signature, PKI, SBOM, attestation, sandbox, npm/package
publication or global-installer claim; no GitHub admin protection/ruleset settings or
external consumer outcome is claimed here. External consumer migration/use evidence
belongs to issue #102.
