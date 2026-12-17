# Discovery instrument

Model-free instrument for the `V2.6.0` interactive engineering discovery
horizon. It is a Peritia-side evaluation/protocol corpus, not a skill runtime
requirement and not part of the frozen single-prompt eval runner.

| Path | Holds |
| --- | --- |
| `protocol.md` | frozen baseline, guarantees, unmeasured targets and evaluation layers |
| `upstream.md` | pinned upstream reference metadata (no copied code or dependency) |
| `scenarios.json` | 12 frozen baseline scenarios plus 1 post-baseline Peritia dogfooding scenario with seeded critical risks and expected stop/guarantees |
| `dx-protocol.md` | frozen model-free discovery DX evaluation protocol for #99/SPEC-0160 (arms, pins, metrics, manual protocol, promotion/stop; live comparison budget-gated) |
| `dx-tasks.md` | frozen DX task matrix and independent rubric referencing the untouched scenarios plus held-out variants and traps |
| `sessions/` | sanitized structured recordings of fresh human-reviewed discovery sessions |
| `../../../scripts/lib/discovery-protocol.mjs` | pure scenario/transcript validator |
| `../../../scripts/check-discovery-protocol.mjs` | read-only checker CLI |

## Running

```sh
node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json
node scripts/check-discovery-protocol.mjs --transcript <recorded-session.json> --json
```

The CLI validates the corpus when no transcript is given and validates each
transcript against its scenario. It never calls a model, never writes, and exits
0 for valid input, 1 for findings and 2 for usage/read errors. A transcript is a
small structured record of turns, explicit human decisions, blocking questions,
accepted risks and seeded critical-risk dispositions; it does not replace the
human-readable conversation.

## Boundary

The skill package stays portable Markdown under `skills/find-blind-spots/`.
This instrument supplies deterministic E0/E1 checks and frozen scenarios for
future manual or budget-gated comparison. The DX artifacts extend that protocol
for #99/SPEC-0160 without editing the frozen protocol/scenarios. No paid run,
model judge, persistent `DecisionFrontier`, external-repo dependency or
production skill requirement is created here.
