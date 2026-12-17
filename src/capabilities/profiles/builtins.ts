// builtins.ts — minimal, non-mandatory starting profiles built only from
// existing indexed skills.
//
// These are examples, not mandatory defaults and not a registry: `core`,
// `python` and `rust` select existing skills from `skills.index.json`. No
// `research`/`data`/`modernization` requirements and no trait engine belong to
// this slice. Required gates and version pins are empty here.

import { emptyFragment, type ProfileFragment } from "./model.ts"

function builtin(overrides: Partial<ProfileFragment>): ProfileFragment {
  return { ...emptyFragment(), ...overrides }
}

export const BUILTIN_PROFILES: Readonly<Record<string, ProfileFragment>> = {
  core: builtin({
    name: "core",
    enabled: ["find-blind-spots", "implement-from-prompt", "review-code"],
  }),
  python: builtin({
    name: "python",
    extends: ["core"],
    enabled: ["python-luminary"],
  }),
  rust: builtin({
    name: "rust",
    extends: ["core"],
    enabled: ["rust-luminary"],
  }),
}

export const BUILTIN_PROFILE_NAMES: readonly string[] = Object.keys(BUILTIN_PROFILES).sort()

export function builtinProfile(name: string): ProfileFragment | null {
  return Object.prototype.hasOwnProperty.call(BUILTIN_PROFILES, name) ? (BUILTIN_PROFILES[name] ?? null) : null
}
