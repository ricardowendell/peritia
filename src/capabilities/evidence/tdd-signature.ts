// tdd-signature.ts — read a recorded transcript for the test-first signature.
//
// Pure reader migrated from scripts/lib/tdd-signature.mjs by SPEC-0153 (#90
// ARCH1 pilot). It changes nothing the runner wrote, adds no assertion kind,
// flag, stage or store field, and uses no filesystem, network, process or clock.
// The legacy .mjs path stays as a thin re-export wrapper for existing callers.

import { createHash } from "node:crypto"

const CODE = /\.(?:[cm]?[jt]sx?|py|rb|go|rs|java|cs|php|kt|swift)$/i
const TEST_DIR = /(^|\/)(?:tests?|__tests__|spec)(\/|$)/i
const TEST_FILE = /\.(?:test|spec)\.[^/]+$/i

// A command that runs a test runner. Deliberately a small closed list: this
// answers "was a test run before the implementation", not "was any command
// red", and an unknown runner must not be guessed at.
const TEST_COMMAND =
  /(?:^|[\s;&|(])(?:node\s+--test|npm\s+(?:run\s+)?test|pnpm\s+(?:run\s+)?test|yarn\s+(?:run\s+)?test|bun\s+test|npx\s+(?:vitest|jest)|vitest|jest|pytest|python3?\s+-m\s+pytest|go\s+test|cargo\s+test|deno\s+test)(?=$|[\s;&|)])/

export type PathClass = "other" | "test" | "source"
export type TranscriptEvent = Record<string, unknown>
type LooseRecord = Record<string, unknown>

type Mutation = {
  index: number
  tool: unknown
  path: string | null
  class: PathClass
  added: number
}

type TestRun = {
  index: number
  command: string
  exit: number | null
  failed: boolean
}

export type TddSignature = {
  version: string
  events: number
  mutations: number
  testFirst: boolean
  redBeforeImplementation: boolean
  testFiles: string[]
  sourceFiles: string[]
  firstTestWrite: { index: number; path: string | null } | null
  firstSourceWrite: { index: number; path: string | null } | null
  added: { test: number; source: number }
  testRuns: TestRun[]
}

export const SIGNATURE_VERSION = createHash("sha256")
  .update("tdd-signature-v1:write-content+edit-additions+test-run-exit")
  .digest("hex")
  .slice(0, 16)

function recordOf(value: unknown): LooseRecord {
  return value !== null && typeof value === "object" ? (value as LooseRecord) : {}
}

export function classifyPath(path: unknown): PathClass {
  const p = String(path ?? "").replace(/\\/g, "/")
  if (!CODE.test(p)) return "other"
  return TEST_DIR.test(p) || TEST_FILE.test(p) ? "test" : "source"
}

function countLines(text: unknown): number {
  const s = String(text ?? "")
  if (!s) return 0
  return s.replace(/\n$/, "").split("\n").length
}

// The runner stores JSONL inside a fenced block after `## Transcript`. Accept
// raw JSONL too, so a caller can pass either shape.
export function parseEvents(transcript: unknown): TranscriptEvent[] {
  const text = String(transcript ?? "")
  const lines = text.split("\n")
  const start = lines.findIndex((line) => line.trim() === "## Transcript")
  let body = lines
  if (start !== -1) {
    let i = start + 1
    while (i < lines.length && lines[i]?.trim() !== "```") i++
    const from = i + 1
    let to = from
    while (to < lines.length && lines[to]?.trim() !== "```") to++
    body = lines.slice(from, to)
  }
  const events: TranscriptEvent[] = []
  for (const line of body) {
    if (!line.trim().startsWith("{")) continue
    try {
      events.push(JSON.parse(line) as TranscriptEvent)
    } catch {
      // A truncated stream is still readable up to the last complete frame.
    }
  }
  return events
}

function stateOf(event: TranscriptEvent): { part: LooseRecord; state: LooseRecord } {
  const part = recordOf(event.part)
  const state = recordOf(part.state)
  return { part, state }
}

function pathOf(state: LooseRecord): string | null {
  const input = recordOf(state.input)
  const candidate = (input.path ?? input.filePath ?? input.file ?? null) as string | null
  return candidate
}

// `write` carries its content; `edit` carries a patch whose `additions` is the
// count the tool already computed. Fall back to counting the patch's `+` lines
// when an older stream omitted the field.
function addedLinesOf(state: LooseRecord): number {
  const files = recordOf(recordOf(state.metadata).metadata).files
  if (Array.isArray(files) && files.length) {
    const target = pathOf(state)
    const input = recordOf(state.input)
    const entries = files.map((entry) => recordOf(entry))
    const entry = entries.find((f) => f.file === target || f.file === input.path) ?? entries[0]
    if (Number.isInteger(entry?.additions)) return entry?.additions as number
    if (typeof entry?.patch === "string") {
      return entry.patch
        .split("\n")
        .filter((line) => line.startsWith("+") && !line.startsWith("+++")).length
    }
  }
  const input = recordOf(state.input)
  if (typeof input.newString === "string") return countLines(input.newString)
  return 0
}

function exitOf(state: LooseRecord): number | null {
  const metadata = recordOf(state.metadata)
  const candidates = [recordOf(metadata.metadata).exit, metadata.exit, state.exit]
  for (const value of candidates) {
    if (typeof value === "number" && Number.isFinite(value)) return value
    if (typeof value === "string" && /^-?\d+$/.test(value.trim())) return Number(value)
  }
  return null
}

// A runner is routinely piped (`node --test | tail`, `node --test; echo $?`),
// so the shell tool's exit is the last pipeline element's, not the test's. The
// transcript still records the verdict, and this reader must not turn a red run
// into a green one just because the wrapper masked its status. The explicit
// `EXIT=<n>` marker wins; then the runner's own failure summary; then the tool
// exit.
function failedRun(output: unknown, exit: number | null): boolean {
  const text = String(output ?? "")
  const markers = [...text.matchAll(/(?:^|\n)\s*EXIT=(-?\d+)\s*(?=\n|$)/g)]
  if (markers.length) return Number(markers[markers.length - 1]?.[1]) !== 0
  const failCounts = [...text.matchAll(/(?:^|\n)\s*ℹ fail (\d+)/g)]
  if (failCounts.length) return Number(failCounts[failCounts.length - 1]?.[1]) > 0
  if (/(?:^|\n)\s*✖ failing tests:/m.test(text)) return true
  if (/(?:^|\n)\s*'test failed'/m.test(text)) return true
  if (/(?:^|\n)\s*FAIL\b/m.test(text)) return true
  return exit !== null && exit !== 0
}

function isMutation(tool: unknown): boolean {
  return tool === "write" || tool === "edit"
}

export function signature(transcript: unknown): TddSignature {
  const events = parseEvents(transcript)
  const mutations: Mutation[] = []
  const testRuns: TestRun[] = []

  events.forEach((event, index) => {
    if (recordOf(event).type !== "tool_use") return
    const { part, state } = stateOf(event)
    const tool = part.tool
    if (isMutation(tool)) {
      const path = pathOf(state)
      if (!path) return
      mutations.push({
        index,
        tool,
        path,
        class: classifyPath(path),
        added: tool === "write" ? countLines(recordOf(state.input).content) : addedLinesOf(state),
      })
      return
    }
    if (tool === "shell" || tool === "bash") {
      const command = String(recordOf(state.input).command ?? "")
      if (!TEST_COMMAND.test(command)) return
      const exit = exitOf(state)
      const output = state.output ?? recordOf(state.metadata).output ?? ""
      testRuns.push({ index, command: command.trim(), exit, failed: failedRun(output, exit) })
    }
  })

  const firstTest = mutations.find((m) => m.class === "test") ?? null
  const firstSource = mutations.find((m) => m.class === "source") ?? null
  const testFirst = firstTest !== null && (firstSource === null || firstTest.index < firstSource.index)
  // The red must be *this unit's* red: the test exists before the failing run,
  // and the failing run precedes the implementation. A pre-existing broken
  // suite, failing before any write, is not evidence of a TDD step.
  const redBeforeImplementation =
    firstTest !== null &&
    firstSource !== null &&
    testRuns.some(
      (run) => run.failed && firstTest.index < run.index && run.index < firstSource.index,
    )

  const filesOf = (klass: PathClass): string[] => [
    ...new Set(
      mutations.filter((m) => m.class === klass).map((m) => m.path).filter((p): p is string => p !== null),
    ),
  ]
  const addedOf = (klass: PathClass): number =>
    mutations.filter((m) => m.class === klass).reduce((sum, m) => sum + m.added, 0)

  return {
    version: SIGNATURE_VERSION,
    events: events.length,
    mutations: mutations.length,
    testFirst,
    redBeforeImplementation,
    testFiles: filesOf("test"),
    sourceFiles: filesOf("source"),
    firstTestWrite: firstTest ? { index: firstTest.index, path: firstTest.path } : null,
    firstSourceWrite: firstSource ? { index: firstSource.index, path: firstSource.path } : null,
    added: { test: addedOf("test"), source: addedOf("source") },
    testRuns,
  }
}
