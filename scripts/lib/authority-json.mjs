// authority-json.mjs — bounded, duplicate-key-safe JSON reader for the
// enforced review semantic authority file (SPEC-0218).
//
// Dependency-free and authority-only: ordinary assessment JSON parsing stays
// on JSON.parse. This module reads at most 1 MiB plus one byte, rejects invalid
// UTF-8, scans the complete JSON grammar, strings and decoded object keys
// (including escape-equivalent duplicates) at nesting depth <= 32, and only
// then constructs the parsed value. It performs no network, model or write
// operation.

import { closeSync, openSync, readSync } from "node:fs"

export const AUTHORITY_JSON_MAX_BYTES = 1024 * 1024
export const AUTHORITY_JSON_MAX_DEPTH = 32

export class AuthorityJsonError extends Error {
  constructor(message) {
    super(message)
    this.name = "AuthorityJsonError"
  }
}

function isWhitespace(code) {
  return code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d
}

function isDigit(code) {
  return code >= 0x30 && code <= 0x39
}

function isHexDigit(code) {
  return (
    (code >= 0x30 && code <= 0x39) ||
    (code >= 0x41 && code <= 0x46) ||
    (code >= 0x61 && code <= 0x66)
  )
}

// Complete lexical/structural screen. No value is constructed until this
// function returns successfully.
function scanAuthorityJson(text) {
  let index = 0
  const length = text.length

  function fail(message) {
    throw new AuthorityJsonError(message)
  }

  function skipWhitespace() {
    while (index < length && isWhitespace(text.charCodeAt(index))) index += 1
  }

  function scanString() {
    if (text.charCodeAt(index) !== 0x22) fail("expected a JSON string")
    index += 1
    let out = ""
    while (index < length) {
      const code = text.charCodeAt(index)
      if (code === 0x22) {
        index += 1
        return out
      }
      if (code === 0x5c) {
        index += 1
        if (index >= length) fail("malformed string escape")
        const escaped = text.charCodeAt(index)
        index += 1
        if (escaped === 0x22) out += '"'
        else if (escaped === 0x5c) out += "\\"
        else if (escaped === 0x2f) out += "/"
        else if (escaped === 0x62) out += "\b"
        else if (escaped === 0x66) out += "\f"
        else if (escaped === 0x6e) out += "\n"
        else if (escaped === 0x72) out += "\r"
        else if (escaped === 0x74) out += "\t"
        else if (escaped === 0x75) {
          if (index + 4 > length) fail("malformed unicode escape")
          let value = 0
          for (let offset = 0; offset < 4; offset += 1) {
            const hex = text.charCodeAt(index + offset)
            if (!isHexDigit(hex)) fail("malformed unicode escape")
            value = value * 16 + parseInt(text[index + offset], 16)
          }
          index += 4
          out += String.fromCharCode(value)
        } else {
          fail("malformed string escape")
        }
        continue
      }
      if (code < 0x20) fail("unescaped control character in JSON string")
      out += text[index]
      index += 1
    }
    fail("unterminated JSON string")
  }

  function scanNumber() {
    if (text[index] === "-") index += 1
    if (index >= length) fail("malformed JSON number")
    if (text[index] === "0") {
      index += 1
      if (index < length && isDigit(text.charCodeAt(index))) fail("leading zero in JSON number")
    } else if (isDigit(text.charCodeAt(index))) {
      while (index < length && isDigit(text.charCodeAt(index))) index += 1
    } else {
      fail("malformed JSON number")
    }
    if (text[index] === ".") {
      index += 1
      if (index >= length || !isDigit(text.charCodeAt(index))) fail("malformed JSON fraction")
      while (index < length && isDigit(text.charCodeAt(index))) index += 1
    }
    if (text[index] === "e" || text[index] === "E") {
      index += 1
      if (text[index] === "+" || text[index] === "-") index += 1
      if (index >= length || !isDigit(text.charCodeAt(index))) fail("malformed JSON exponent")
      while (index < length && isDigit(text.charCodeAt(index))) index += 1
    }
  }

  function scanLiteral(literal) {
    if (text.slice(index, index + literal.length) !== literal) fail("malformed JSON literal")
    index += literal.length
  }

  function scanValue(parentDepth) {
    skipWhitespace()
    if (index >= length) fail("unexpected end of JSON input")
    const ch = text[index]
    if (ch === "{") {
      const depth = parentDepth + 1
      if (depth > AUTHORITY_JSON_MAX_DEPTH) {
        fail(`JSON nesting exceeds maximum depth ${AUTHORITY_JSON_MAX_DEPTH}`)
      }
      index += 1
      skipWhitespace()
      const keys = new Set()
      if (text[index] === "}") {
        index += 1
        return
      }
      for (;;) {
        skipWhitespace()
        if (text[index] !== '"') fail("expected a JSON object key")
        const key = scanString()
        if (keys.has(key)) fail(`duplicate JSON object key ${JSON.stringify(key)}`)
        keys.add(key)
        skipWhitespace()
        if (text[index] !== ":") fail("expected ':' after JSON object key")
        index += 1
        scanValue(depth)
        skipWhitespace()
        const separator = text[index]
        index += 1
        if (separator === "}") return
        if (separator !== ",") fail("expected ',' or '}' in JSON object")
      }
    }
    if (ch === "[") {
      const depth = parentDepth + 1
      if (depth > AUTHORITY_JSON_MAX_DEPTH) {
        fail(`JSON nesting exceeds maximum depth ${AUTHORITY_JSON_MAX_DEPTH}`)
      }
      index += 1
      skipWhitespace()
      if (text[index] === "]") {
        index += 1
        return
      }
      for (;;) {
        scanValue(depth)
        skipWhitespace()
        const separator = text[index]
        index += 1
        if (separator === "]") return
        if (separator !== ",") fail("expected ',' or ']' in JSON array")
      }
    }
    if (ch === '"') {
      scanString()
      return
    }
    if (ch === "-" || isDigit(ch.charCodeAt(0))) {
      scanNumber()
      return
    }
    if (ch === "t") {
      scanLiteral("true")
      return
    }
    if (ch === "f") {
      scanLiteral("false")
      return
    }
    if (ch === "n") {
      scanLiteral("null")
      return
    }
    fail("unexpected character in JSON input")
  }

  scanValue(0)
  skipWhitespace()
  if (index !== length) fail("trailing content after JSON value")
}

export function parseAuthorityJsonBytes(bytes) {
  if (!(bytes instanceof Uint8Array)) {
    throw new AuthorityJsonError("authority input must be bytes")
  }
  if (bytes.length > AUTHORITY_JSON_MAX_BYTES) {
    throw new AuthorityJsonError(`authority input exceeds ${AUTHORITY_JSON_MAX_BYTES} bytes`)
  }
  let text
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch {
    throw new AuthorityJsonError("authority input is not valid UTF-8")
  }
  scanAuthorityJson(text)
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new AuthorityJsonError(`invalid JSON: ${error.message}`)
  }
}

export function readAuthorityJsonFile(file) {
  const fd = openSync(file, "r")
  try {
    const buffer = Buffer.alloc(AUTHORITY_JSON_MAX_BYTES + 1)
    let total = 0
    while (total < buffer.length) {
      const count = readSync(fd, buffer, total, buffer.length - total, null)
      if (count <= 0) break
      total += count
    }
    if (total > AUTHORITY_JSON_MAX_BYTES) {
      throw new AuthorityJsonError(`authority input exceeds ${AUTHORITY_JSON_MAX_BYTES} bytes`)
    }
    return parseAuthorityJsonBytes(buffer.subarray(0, total))
  } finally {
    closeSync(fd)
  }
}
