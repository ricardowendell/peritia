import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import {
  AUTHORITY_JSON_MAX_BYTES,
  AUTHORITY_JSON_MAX_DEPTH,
  AuthorityJsonError,
  parseAuthorityJsonBytes,
  readAuthorityJsonFile,
} from "./authority-json.mjs"

const bytesOf = (text) => Buffer.from(text, "utf8")

function nestedObjectJson(depth) {
  let value = 1
  for (let index = 0; index < depth; index += 1) value = { a: value }
  return JSON.stringify(value)
}

function paddedObjectJson(totalBytes) {
  const prefix = '{"pad":"'
  const suffix = '"}'
  const padLength = totalBytes - Buffer.byteLength(prefix) - Buffer.byteLength(suffix)
  return `${prefix}${"a".repeat(padLength)}${suffix}`
}

test("authority JSON parser accepts exact size/depth bounds and rejects over-limit input", () => {
  assert.equal(AUTHORITY_JSON_MAX_BYTES, 1024 * 1024)
  assert.equal(AUTHORITY_JSON_MAX_DEPTH, 32)

  const exact = paddedObjectJson(AUTHORITY_JSON_MAX_BYTES)
  assert.equal(Buffer.byteLength(exact), AUTHORITY_JSON_MAX_BYTES)
  const parsed = parseAuthorityJsonBytes(bytesOf(exact))
  assert.equal(parsed.pad.length, AUTHORITY_JSON_MAX_BYTES - 10)

  const over = paddedObjectJson(AUTHORITY_JSON_MAX_BYTES + 1)
  assert.throws(() => parseAuthorityJsonBytes(bytesOf(over)), /exceeds 1048576 bytes/)

  const depth32 = nestedObjectJson(32)
  assert.doesNotThrow(() => parseAuthorityJsonBytes(bytesOf(depth32)))
  const depth33 = nestedObjectJson(33)
  assert.throws(() => parseAuthorityJsonBytes(bytesOf(depth33)), /maximum depth 32/)
})

test("authority JSON reader enforces the same size bound from files", () => {
  const temp = mkdtempSync(join(tmpdir(), "authority-json-test-"))
  try {
    const exactPath = join(temp, "exact.json")
    writeFileSync(exactPath, paddedObjectJson(AUTHORITY_JSON_MAX_BYTES))
    assert.equal(typeof readAuthorityJsonFile(exactPath).pad, "string")

    const overPath = join(temp, "over.json")
    writeFileSync(overPath, paddedObjectJson(AUTHORITY_JSON_MAX_BYTES + 1))
    assert.throws(() => readAuthorityJsonFile(overPath), /exceeds 1048576 bytes/)

    const muchOverPath = join(temp, "much-over.json")
    writeFileSync(muchOverPath, paddedObjectJson(AUTHORITY_JSON_MAX_BYTES * 2))
    assert.throws(() => readAuthorityJsonFile(muchOverPath), AuthorityJsonError)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("authority JSON parser rejects duplicate decoded keys including nested and escaped equivalents", () => {
  assert.throws(
    () => parseAuthorityJsonBytes(bytesOf('{"a":1,"a":2}')),
    /duplicate JSON object key "a"/,
  )
  assert.throws(
    () => parseAuthorityJsonBytes(bytesOf('{"a":1,"\\u0061":2}')),
    /duplicate JSON object key "a"/,
  )
  assert.throws(
    () => parseAuthorityJsonBytes(bytesOf('{"outer":{"x":1,"x":2}}')),
    /duplicate JSON object key "x"/,
  )
  assert.throws(
    () => parseAuthorityJsonBytes(bytesOf('{"__proto__":1,"\\u005f_proto__":2}')),
    /duplicate JSON object key "__proto__"/,
  )
  assert.throws(
    () => parseAuthorityJsonBytes(bytesOf('[{"a":1,"a":2}]')),
    /duplicate JSON object key "a"/,
  )
})

test("authority JSON parser decodes string escapes and ignores structural characters inside strings", () => {
  const text = String.raw`{"text":"a{b}[c]:,d\"e\\f\/g\n\t\u0041","nested":[{"ok":true,"none":null}],"number":-12.5e+2}`
  const value = parseAuthorityJsonBytes(bytesOf(text))
  assert.equal(value.text, 'a{b}[c]:,d"e\\f/g\n\tA')
  assert.deepEqual(value.nested, [{ ok: true, none: null }])
  assert.equal(value.number, -1250)
  assert.throws(() => parseAuthorityJsonBytes(bytesOf('{"a":"line\nbreak"}')), /control character/)
})

test("authority JSON parser rejects invalid UTF-8, invalid JSON, trailing content and malformed escapes", () => {
  assert.throws(
    () => parseAuthorityJsonBytes(Buffer.from([0x7b, 0x22, 0x61, 0x22, 0x3a, 0x22, 0xff, 0x22, 0x7d])),
    /not valid UTF-8/,
  )
  assert.throws(
    () => parseAuthorityJsonBytes(Buffer.from('{"a":"\u00e9"}', "latin1")),
    /not valid UTF-8/,
  )
  assert.throws(() => parseAuthorityJsonBytes(bytesOf("\uFEFF{\"a\":1}")), /unexpected character|trailing/)

  const malformed = [
    "",
    "{",
    '{"a":}',
    '{"a":1,}',
    "[1,]",
    "01",
    "+1",
    "NaN",
    '{"a":1} trailing',
    '{"a":1}{"b":2}',
    '{"a":"unterminated}',
    '{"a":"\\x41"}',
    '{"a":"\\u12G4"}',
    '{"a":"\\u12"}',
  ]
  for (const text of malformed) {
    assert.throws(() => parseAuthorityJsonBytes(bytesOf(text)), AuthorityJsonError, text)
  }
})

test("authority JSON parser handles prototype-named keys without prototype mutation", () => {
  const value = parseAuthorityJsonBytes(
    bytesOf('{"__proto__":{"polluted":true},"constructor":1,"toString":"hex","hasOwnProperty":true}'),
  )
  assert.equal(Object.getPrototypeOf(value), Object.prototype)
  assert.equal(Object.prototype.hasOwnProperty.call(value, "__proto__"), true)
  assert.equal(Object.prototype.polluted, undefined)
  assert.equal(({}).polluted, undefined)
  assert.equal(value.constructor, 1)
  assert.equal(value.toString, "hex")
  assert.equal(value.hasOwnProperty, true)
})
