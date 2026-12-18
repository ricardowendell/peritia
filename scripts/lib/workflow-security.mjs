// workflow-security.mjs — pure, deterministic GitHub Actions workflow checks.
//
// This module is text-in / findings-out: no filesystem, process, network, clock
// or model access and no external modules. The effectful entry point reads the
// workflow text and passes it here. Every finding is an error-level object with
// a stable rule id, a 1-based line and an actionable message; findings are
// sorted deterministically by line, rule and message.

export const WORKFLOW_SECURITY_RULES = Object.freeze({
  malformed: "malformed-workflow",
  forbiddenTrigger: "forbidden-trigger",
  missingPermissions: "missing-permissions",
  writePermissions: "write-permissions",
  unpinnedAction: "unpinned-action",
  missingVersionComment: "missing-version-comment",
  secretsReference: "secrets-reference",
  continueOnError: "continue-on-error",
})

const FORBIDDEN_TRIGGERS = new Set(["pull_request_target"])
const SHA_RE = /^[0-9a-fA-F]{40}$/
const VERSION_COMMENT_RE = /\bv?\d+\.\d+(?:\.\d+)?(?:[-+][0-9A-Za-z.-]+)?\b/
const TRUTHY_RE = /^(?:true|yes|on|1)$/i

function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

function indentOf(line) {
  return line.length - line.trimStart().length
}

function isSkippable(line) {
  const trimmed = line.trim()
  return !trimmed || trimmed.startsWith("#")
}

/** Split a YAML line into code and a trailing comment outside quotes. */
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

function makeFinding(rule, line, message, subject) {
  const finding = { rule, level: "error", line, message }
  if (subject !== undefined) finding.subject = subject
  return finding
}

function parseTriggerList(text) {
  return text
    .replace(/^\[/, "")
    .replace(/\]$/, "")
    .split(",")
    .map((part) => part.trim().replace(/^["']|["']$/g, "").split(":")[0].trim())
    .filter(Boolean)
}

function parseTopOnBlock(lines, onIndex, onIndent) {
  const { code } = splitComment(lines[onIndex])
  const after = code.slice(code.indexOf(":") + 1).trim()
  if (after) return parseTriggerList(after)
  const triggers = []
  let childIndent = null
  for (let i = onIndex + 1; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const indent = indentOf(raw)
    if (indent <= onIndent) break
    if (childIndent === null) childIndent = indent
    if (indent !== childIndent) continue
    const codeLine = splitComment(raw).code.trim()
    if (codeLine.startsWith("- ")) {
      const name = codeLine.slice(2).trim().split(":")[0].trim().replace(/^["']|["']$/g, "")
      if (name) triggers.push(name)
      continue
    }
    const match = codeLine.match(/^([A-Za-z0-9_-]+):/)
    if (match) triggers.push(match[1])
  }
  return triggers
}

function parsePermissionEntries(lines, index, indent, inline) {
  const entries = []
  if (inline) {
    const trimmed = inline.trim()
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      for (const part of trimmed.slice(1, -1).split(",")) {
        const pair = part.trim()
        if (!pair) continue
        const match = pair.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/)
        if (match) entries.push({ scope: match[1], value: match[2].trim().replace(/^["']|["']$/g, ""), line: index + 1 })
      }
    } else if (/^(read-all|write-all|none)$/i.test(trimmed)) {
      entries.push({ scope: "(all)", value: trimmed.toLowerCase(), line: index + 1 })
    } else {
      const match = trimmed.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/)
      if (match) entries.push({ scope: match[1], value: match[2].trim().replace(/^["']|["']$/g, ""), line: index + 1 })
    }
    return entries
  }
  for (let i = index + 1; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const lineIndent = indentOf(raw)
    if (lineIndent <= indent) break
    const codeLine = splitComment(raw).code.trim()
    const match = codeLine.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/)
    if (match) {
      entries.push({ scope: match[1], value: match[2].trim().replace(/^["']|["']$/g, ""), line: i + 1 })
    }
  }
  return entries
}

function stepLabelForLine(lines, targetIndex) {
  let start = -1
  let stepIndent = null
  for (let i = targetIndex; i >= 0; i--) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const trimmed = raw.trimStart()
    if (!trimmed.startsWith("- ")) continue
    const indent = indentOf(raw)
    if (i === targetIndex || indent < indentOf(lines[targetIndex])) {
      start = i
      stepIndent = indent
      break
    }
  }
  if (start < 0) return "(non-step)"
  let end = lines.length
  for (let i = start + 1; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    if (indentOf(raw) <= stepIndent) {
      end = i
      break
    }
  }
  const fields = { name: "", uses: "", run: "" }
  for (let i = start; i < end; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const codeLine = splitComment(raw).code.trim()
    const content = i === start ? codeLine.replace(/^-\s+/, "") : codeLine
    const match = content.match(/^(name|uses|run):\s*(.*)$/)
    if (!match) continue
    const key = match[1]
    if (fields[key]) continue
    let value = match[2].trim().replace(/^["']|["']$/g, "")
    if ((value === "|" || value === ">") && key === "run") {
      for (let j = i + 1; j < end; j++) {
        if (isSkippable(lines[j])) continue
        value = splitComment(lines[j]).code.trim()
        break
      }
    }
    fields[key] = value
  }
  return fields.name || fields.uses || fields.run || "(unnamed step)"
}

/**
 * Validate a GitHub Actions workflow text for the repository's security baseline.
 *
 * Returns `{ ok, findings }`; `findings` is deterministic and each entry has
 * `{ rule, level: "error", line, message, subject? }`. It never executes the
 * workflow or any command.
 */
export function validateWorkflowSecurity(text) {
  if (typeof text !== "string" || !text.trim()) {
    return {
      ok: false,
      findings: [makeFinding("malformed-workflow", 1, "workflow text must be a non-empty YAML document")],
    }
  }

  const lines = text.replace(/\r\n?/g, "\n").split("\n")
  const findings = []
  const add = (rule, index, message, subject) => {
    findings.push(makeFinding(rule, index >= 0 ? index + 1 : 1, message, subject))
  }

  let onIndex = -1
  let onIndent = 0
  let jobsIndex = -1
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    if (indentOf(raw) !== 0) continue
    const codeLine = splitComment(raw).code.trim()
    const match = codeLine.match(/^([A-Za-z0-9_-]+):(.*)$/)
    if (!match) continue
    if (match[1] === "on" && onIndex < 0) {
      onIndex = i
      onIndent = indentOf(raw)
    } else if (match[1] === "jobs" && jobsIndex < 0) {
      jobsIndex = i
    }
  }

  if (onIndex < 0) {
    add("malformed-workflow", -1, "workflow has no top-level `on:` trigger block")
  } else {
    const triggers = parseTopOnBlock(lines, onIndex, onIndent)
    if (triggers.length === 0) {
      add("malformed-workflow", onIndex, "workflow `on:` block declares no triggers")
    }
    for (const trigger of triggers) {
      if (FORBIDDEN_TRIGGERS.has(trigger)) {
        add(
          "forbidden-trigger",
          onIndex,
          `forbidden trigger \`${trigger}\`; use \`pull_request\` with no secrets so fork runs stay unprivileged`,
          trigger,
        )
      }
    }
  }

  if (jobsIndex < 0) {
    add("malformed-workflow", -1, "workflow has no top-level `jobs:` block")
  } else {
    const jobsCode = splitComment(lines[jobsIndex]).code.trim()
    const afterJobs = jobsCode.slice(jobsCode.indexOf(":") + 1).trim()
    let jobCount = 0
    let stepsCount = 0
    if (!afterJobs) {
      for (let i = jobsIndex + 1; i < lines.length; i++) {
        const raw = lines[i]
        if (isSkippable(raw)) continue
        const indent = indentOf(raw)
        if (indent === 0) break
        const codeLine = splitComment(raw).code.trim()
        if (/^[A-Za-z0-9_-]+:\s*$/.test(codeLine)) jobCount++
        if (/^steps:\s*$/.test(codeLine)) stepsCount++
      }
    }
    if (jobCount === 0) {
      add("malformed-workflow", jobsIndex, "workflow `jobs:` block declares no jobs")
    }
    if (stepsCount === 0) {
      add("malformed-workflow", jobsIndex, "workflow `jobs:` block declares no `steps:` list")
    }
  }

  // Permissions: explicit top-level contents: read, never a write scope anywhere.
  let topPermissionsIndex = -1
  let topPermissionsEntries = []
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const indent = indentOf(raw)
    const codeLine = splitComment(raw).code.trim()
    const match = codeLine.match(/^permissions:\s*(.*)$/)
    if (!match) continue
    const entries = parsePermissionEntries(lines, i, indent, match[1])
    if (indent === 0) {
      topPermissionsIndex = i
      topPermissionsEntries = entries
    }
    let wrote = false
    for (const entry of entries) {
      if (/\bwrite\b/i.test(entry.value)) {
        wrote = true
        add(
          "write-permissions",
          entry.line - 1,
          `permission \`${entry.scope}: ${entry.value}\` grants write access; only read-only scopes are allowed`,
          `${entry.scope}: ${entry.value}`,
        )
      }
    }
    if (indent === 0 && !wrote) {
      const hasContentsRead = entries.some((entry) => entry.scope === "contents" && entry.value.toLowerCase() === "read")
      if (!hasContentsRead) {
        const rendered = entries.length ? entries.map((entry) => `${entry.scope}: ${entry.value}`).join(", ") : "(empty)"
        add(
          "missing-permissions",
          i,
          `top-level permissions must declare \`contents: read\`; found ${rendered}`,
        )
      }
    }
  }
  if (topPermissionsIndex < 0) {
    add("missing-permissions", -1, "workflow must declare explicit top-level `permissions: contents: read`")
  } else if (topPermissionsEntries.length === 0) {
    const hasEmpty = lines[topPermissionsIndex].includes(":")
    if (hasEmpty) {
      const hasMissing = findings.some((finding) => finding.rule === "missing-permissions")
      if (!hasMissing) {
        add("missing-permissions", topPermissionsIndex, "top-level permissions must declare `contents: read`")
      }
    }
  }

  // Actions: remote uses must be pinned to a 40-hex commit SHA with a readable version comment.
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const { code, comment } = splitComment(raw)
    const usesMatch = code.match(/^\s*(?:-\s+)?uses:\s*(.+?)\s*$/)
    if (!usesMatch) continue
    const rawValue = usesMatch[1].trim().replace(/^["']|["']$/g, "")
    if (rawValue.startsWith("./")) continue
    const at = rawValue.lastIndexOf("@")
    if (at <= 0 || at === rawValue.length - 1) {
      add(
        "unpinned-action",
        i,
        `\`uses: ${rawValue}\` has no \`@<40-hex commit SHA>\`; pin remote actions to an immutable commit`,
        rawValue,
      )
      continue
    }
    const name = rawValue.slice(0, at)
    const ref = rawValue.slice(at + 1)
    if (!SHA_RE.test(ref)) {
      add(
        "unpinned-action",
        i,
        `action \`${name}\` uses mutable ref \`@${ref}\`; pin to a verified immutable 40-hex commit SHA with a readable version comment`,
        name,
      )
      continue
    }
    if (!comment || !VERSION_COMMENT_RE.test(comment)) {
      add(
        "missing-version-comment",
        i,
        `pinned action \`${name}\` needs a readable version comment on the uses line (for example \`# v7.0.1\`)`,
        name,
      )
    }
  }

  // Secrets references are never allowed in this fork-safe validation workflow.
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const code = splitComment(raw).code
    const match = code.match(/\bsecrets(?:\s*\.\s*[A-Za-z0-9_-]*|\s*\[\s*['"]?[A-Za-z0-9_-]*)/)
    if (match) {
      const subject = match[0].replace(/\s+/g, "").trim()
      add(
        "secrets-reference",
        i,
        `workflow references repository secret \`${subject}\`; validation must not depend on secrets`,
        subject,
      )
    }
  }

  // Required checks may never continue on error.
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    if (isSkippable(raw)) continue
    const codeLine = splitComment(raw).code.trim()
    const match = codeLine.match(/^(?:-\s+)?continue-on-error:\s*(.+)$/)
    if (!match) continue
    const value = match[1].trim().replace(/^["']|["']$/g, "")
    if (!TRUTHY_RE.test(value)) continue
    const label = stepLabelForLine(lines, i)
    add(
      "continue-on-error",
      i,
      `continue-on-error: true on mandatory step "${label}" is forbidden; required checks must fail the job`,
      label,
    )
  }

  findings.sort(
    (a, b) =>
      a.line - b.line ||
      compareText(a.rule, b.rule) ||
      compareText(a.message, b.message) ||
      compareText(a.subject ?? "", b.subject ?? ""),
  )
  return { ok: findings.length === 0, findings }
}
