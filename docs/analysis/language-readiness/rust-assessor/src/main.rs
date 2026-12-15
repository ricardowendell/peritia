// Bounded Rust candidate for the SPEC-0125 readiness-evaluator spike.
// Stdlib-only: minimal JSON parser for the frozen fixture shape, the same
// validation/gate vocabulary as the JS baseline, no production adoption.

use std::collections::{BTreeMap, BTreeSet};
use std::env;
use std::fs;
use std::process;

#[derive(Clone, Debug)]
enum Json {
    Null,
    Bool(bool),
    Num,
    Str(String),
    Arr(Vec<Json>),
    Obj(BTreeMap<String, Json>),
}

struct Parser<'a> {
    bytes: &'a [u8],
    pos: usize,
}

impl<'a> Parser<'a> {
    fn new(text: &'a str) -> Self {
        Self {
            bytes: text.as_bytes(),
            pos: 0,
        }
    }
    fn skip(&mut self) {
        while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_whitespace() {
            self.pos += 1;
        }
    }
    fn parse(&mut self) -> Result<Json, String> {
        self.skip();
        if self.pos >= self.bytes.len() {
            return Err("unexpected end of JSON".into());
        }
        match self.bytes[self.pos] {
            b'{' => self.object(),
            b'[' => self.array(),
            b'"' => self.string().map(Json::Str),
            b't' if self.starts(b"true") => {
                self.pos += 4;
                Ok(Json::Bool(true))
            }
            b'f' if self.starts(b"false") => {
                self.pos += 5;
                Ok(Json::Bool(false))
            }
            b'n' if self.starts(b"null") => {
                self.pos += 4;
                Ok(Json::Null)
            }
            b'-' | b'0'..=b'9' => self.number(),
            other => Err(format!("unexpected byte {} at {}", other, self.pos)),
        }
    }
    fn starts(&self, token: &[u8]) -> bool {
        self.bytes[self.pos..].starts_with(token)
    }
    fn object(&mut self) -> Result<Json, String> {
        self.pos += 1;
        let mut map = BTreeMap::new();
        self.skip();
        if self.pos < self.bytes.len() && self.bytes[self.pos] == b'}' {
            self.pos += 1;
            return Ok(Json::Obj(map));
        }
        loop {
            self.skip();
            let key = self.string()?;
            self.skip();
            if self.pos >= self.bytes.len() || self.bytes[self.pos] != b':' {
                return Err(format!("expected : at {}", self.pos));
            }
            self.pos += 1;
            let value = self.parse()?;
            map.insert(key, value);
            self.skip();
            if self.pos >= self.bytes.len() {
                return Err("unterminated object".into());
            }
            match self.bytes[self.pos] {
                b',' => self.pos += 1,
                b'}' => {
                    self.pos += 1;
                    return Ok(Json::Obj(map));
                }
                _ => return Err(format!("expected , or }} at {}", self.pos)),
            }
        }
    }
    fn array(&mut self) -> Result<Json, String> {
        self.pos += 1;
        let mut items = Vec::new();
        self.skip();
        if self.pos < self.bytes.len() && self.bytes[self.pos] == b']' {
            self.pos += 1;
            return Ok(Json::Arr(items));
        }
        loop {
            items.push(self.parse()?);
            self.skip();
            if self.pos >= self.bytes.len() {
                return Err("unterminated array".into());
            }
            match self.bytes[self.pos] {
                b',' => self.pos += 1,
                b']' => {
                    self.pos += 1;
                    return Ok(Json::Arr(items));
                }
                _ => return Err(format!("expected , or ] at {}", self.pos)),
            }
        }
    }
    fn string(&mut self) -> Result<String, String> {
        if self.pos >= self.bytes.len() || self.bytes[self.pos] != b'"' {
            return Err(format!("expected string at {}", self.pos));
        }
        self.pos += 1;
        let mut out = String::new();
        while self.pos < self.bytes.len() {
            let byte = self.bytes[self.pos];
            self.pos += 1;
            match byte {
                b'"' => return Ok(out),
                b'\\' => {
                    if self.pos >= self.bytes.len() {
                        return Err("unterminated escape".into());
                    }
                    let esc = self.bytes[self.pos];
                    self.pos += 1;
                    match esc {
                        b'"' => out.push('"'),
                        b'\\' => out.push('\\'),
                        b'/' => out.push('/'),
                        b'b' => out.push('\u{0008}'),
                        b'f' => out.push('\u{000c}'),
                        b'n' => out.push('\n'),
                        b'r' => out.push('\r'),
                        b't' => out.push('\t'),
                        b'u' => {
                            if self.pos + 4 > self.bytes.len() {
                                return Err("short unicode escape".into());
                            }
                            let hex = std::str::from_utf8(&self.bytes[self.pos..self.pos + 4])
                                .map_err(|_| "bad utf8")?;
                            let code =
                                u32::from_str_radix(hex, 16).map_err(|_| "bad unicode escape")?;
                            if let Some(ch) = char::from_u32(code) {
                                out.push(ch);
                            }
                            self.pos += 4;
                        }
                        _ => return Err("unknown escape".into()),
                    }
                }
                _ => out.push(byte as char),
            }
        }
        Err("unterminated string".into())
    }
    fn number(&mut self) -> Result<Json, String> {
        let start = self.pos;
        while self.pos < self.bytes.len()
            && matches!(
                self.bytes[self.pos],
                b'-' | b'+' | b'.' | b'e' | b'E' | b'0'..=b'9'
            )
        {
            self.pos += 1;
        }
        let _text = std::str::from_utf8(&self.bytes[start..self.pos]).map_err(|_| "bad number")?;
        Ok(Json::Num)
    }
}

fn parse_json(text: &str) -> Result<Json, String> {
    let mut parser = Parser::new(text);
    let value = parser.parse()?;
    parser.skip();
    if parser.pos != parser.bytes.len() {
        return Err(format!("trailing JSON at {}", parser.pos));
    }
    Ok(value)
}

fn as_obj(value: &Json) -> Option<&BTreeMap<String, Json>> {
    if let Json::Obj(map) = value {
        Some(map)
    } else {
        None
    }
}
fn as_arr(value: &Json) -> Option<&Vec<Json>> {
    if let Json::Arr(items) = value {
        Some(items)
    } else {
        None
    }
}
fn as_str(value: &Json) -> Option<&str> {
    if let Json::Str(s) = value {
        Some(s)
    } else {
        None
    }
}
fn is_null(value: &Json) -> bool {
    matches!(value, Json::Null)
}
fn non_empty(value: Option<&Json>) -> bool {
    matches!(value, Some(Json::Str(s)) if !s.is_empty())
}
fn digest_ok(value: Option<&Json>) -> bool {
    match value {
        Some(Json::Str(s)) if s.starts_with("sha256:") && s.len() == 71 => s[7..]
            .bytes()
            .all(|b| b.is_ascii_hexdigit() && (b.is_ascii_digit() || (b'a'..=b'f').contains(&b))),
        _ => false,
    }
}
fn add(errors: &mut BTreeSet<String>, code: &str) {
    errors.insert(code.to_string());
}
fn valid_identity(errors: &mut BTreeSet<String>, value: Option<&Json>, keys: &[&str], field: &str) {
    let Some(map) = value.and_then(as_obj) else {
        add(errors, &format!("invalid_{}", field));
        return;
    };
    for key in map.keys() {
        if !keys.contains(&key.as_str()) {
            add(errors, "unknown_field");
        }
    }
    for key in keys {
        if !non_empty(map.get(*key)) {
            add(errors, &format!("invalid_{}", field));
        }
    }
}

const OUTCOMES: [&str; 5] = ["pass", "fail", "unknown", "error", "not_applicable"];
const BASES: [&str; 3] = ["execution", "replay", "derived_grading"];
const EXEC_KEYS: [&str; 6] = [
    "model",
    "harness",
    "prompt_context",
    "fixtures_skills",
    "isolation",
    "environment",
];
const GRADING_KEYS: [&str; 4] = ["oracle_assertions", "rubric", "judge", "scoring_policy"];
const RECEIPT_KEYS: [&str; 12] = [
    "schema_version",
    "id",
    "created_at",
    "producer",
    "subject",
    "inputs",
    "policy_digest",
    "execution_identity",
    "grading_identity",
    "evidence_basis",
    "derived_from",
    "results",
];

fn validate(receipt: Option<&Json>, context: &BTreeMap<String, Json>) -> BTreeSet<String> {
    let mut errors = BTreeSet::new();
    let Some(receipt) = receipt.and_then(as_obj) else {
        add(&mut errors, "malformed_receipt");
        return errors;
    };
    for key in receipt.keys() {
        if !RECEIPT_KEYS.contains(&key.as_str()) {
            add(&mut errors, "unknown_field");
        }
    }
    if as_str(receipt.get("schema_version").unwrap_or(&Json::Null)) != Some("1.0.0") {
        add(&mut errors, "unsupported_schema_version");
    }
    if !non_empty(receipt.get("id")) {
        add(&mut errors, "malformed_id");
    }
    if !non_empty(receipt.get("created_at")) {
        add(&mut errors, "malformed_created_at");
    }
    match receipt.get("producer").and_then(as_obj) {
        None => add(&mut errors, "missing_producer"),
        Some(producer) => {
            for key in producer.keys() {
                if key != "name" && key != "version" {
                    add(&mut errors, "unknown_field");
                }
            }
            if !non_empty(producer.get("name")) || !non_empty(producer.get("version")) {
                add(&mut errors, "missing_producer");
            }
        }
    }
    match receipt.get("subject").and_then(as_obj) {
        None => add(&mut errors, "malformed_subject"),
        Some(subject) => {
            for key in subject.keys() {
                if !["repo", "base", "tree"].contains(&key.as_str()) {
                    add(&mut errors, "unknown_field");
                }
            }
            if !non_empty(subject.get("repo")) || !digest_ok(subject.get("tree")) {
                add(&mut errors, "malformed_subject");
            }
            if let Some(base) = subject.get("base") {
                if !is_null(base) && !digest_ok(Some(base)) {
                    add(&mut errors, "malformed_subject");
                }
            }
        }
    }
    match receipt.get("inputs").and_then(as_arr) {
        None => add(&mut errors, "malformed_inputs"),
        Some(inputs) => {
            for input in inputs {
                match as_obj(input) {
                    None => add(&mut errors, "malformed_inputs"),
                    Some(map) => {
                        for key in map.keys() {
                            if key != "ref" && key != "digest" {
                                add(&mut errors, "unknown_field");
                            }
                        }
                        if !non_empty(map.get("ref")) || !digest_ok(map.get("digest")) {
                            add(&mut errors, "malformed_inputs");
                        }
                    }
                }
            }
        }
    }
    if !digest_ok(receipt.get("policy_digest")) {
        add(&mut errors, "malformed_policy_digest");
    }
    valid_identity(
        &mut errors,
        receipt.get("execution_identity"),
        &EXEC_KEYS,
        "execution_identity",
    );
    valid_identity(
        &mut errors,
        receipt.get("grading_identity"),
        &GRADING_KEYS,
        "grading_identity",
    );
    let basis = as_str(receipt.get("evidence_basis").unwrap_or(&Json::Null)).unwrap_or("");
    if !BASES.contains(&basis) {
        add(&mut errors, "invalid_evidence_basis");
    }
    if basis == "derived_grading" {
        match receipt.get("derived_from").and_then(as_obj) {
            None => add(&mut errors, "invalid_derived_from"),
            Some(parent) => {
                for key in parent.keys() {
                    if !["kind", "id", "digest"].contains(&key.as_str()) {
                        add(&mut errors, "unknown_field");
                    }
                }
                let kind = as_str(parent.get("kind").unwrap_or(&Json::Null)).unwrap_or("");
                if !["receipt", "artifact"].contains(&kind)
                    || !non_empty(parent.get("id"))
                    || !digest_ok(parent.get("digest"))
                {
                    add(&mut errors, "invalid_derived_from");
                }
            }
        }
    } else if let Some(parent) = receipt.get("derived_from") {
        if !is_null(parent) {
            add(&mut errors, "invalid_derived_from");
        }
    }
    match receipt.get("results").and_then(as_arr) {
        None => add(&mut errors, "malformed_results"),
        Some(results) => {
            let mut seen = BTreeSet::new();
            for result in results {
                match as_obj(result) {
                    None => add(&mut errors, "malformed_results"),
                    Some(map) => {
                        for key in map.keys() {
                            if !["id", "result", "message"].contains(&key.as_str()) {
                                add(&mut errors, "unknown_field");
                            }
                        }
                        match as_str(map.get("id").unwrap_or(&Json::Null)) {
                            Some(id) if !id.is_empty() => {
                                if !seen.insert(id.to_string()) {
                                    add(&mut errors, "duplicate_predicate");
                                }
                            }
                            _ => add(&mut errors, "malformed_results"),
                        }
                        let outcome =
                            as_str(map.get("result").unwrap_or(&Json::Null)).unwrap_or("");
                        if !OUTCOMES.contains(&outcome) {
                            add(&mut errors, "invalid_result");
                        }
                        if let Some(message) = map.get("message") {
                            if as_str(message).is_none() {
                                add(&mut errors, "malformed_results");
                            }
                        }
                    }
                }
            }
        }
    }
    if !errors.is_empty() {
        return errors;
    }

    let producer = as_obj(receipt.get("producer").unwrap()).unwrap();
    let name = as_str(producer.get("name").unwrap()).unwrap();
    let version = as_str(producer.get("version").unwrap()).unwrap();
    let producer_key = format!("{}@{}", name, version);
    let trusted = context
        .get("trustedProducers")
        .and_then(as_arr)
        .map(|items| {
            items
                .iter()
                .filter_map(|item| as_str(item).map(str::to_string))
                .collect::<BTreeSet<_>>()
        })
        .unwrap_or_default();
    if !trusted.contains(&producer_key) {
        add(&mut errors, "untrusted_producer");
    }
    if let Some(expected) = context.get("subject") {
        if !is_null(expected) {
            let receipt_subject = as_obj(receipt.get("subject").unwrap()).unwrap();
            let actual_tree = as_str(receipt_subject.get("tree").unwrap()).unwrap_or("");
            let expected_tree = match expected {
                Json::Str(text) => Some(text.as_str()),
                Json::Obj(map) => map.get("tree").and_then(as_str),
                _ => None,
            };
            if let Some(tree) = expected_tree {
                if !tree.is_empty() && tree != actual_tree {
                    add(&mut errors, "stale_subject");
                }
            }
        }
    }
    if let Some(expected) = context.get("policyDigest") {
        if !is_null(expected)
            && as_str(expected) != as_str(receipt.get("policy_digest").unwrap_or(&Json::Null))
        {
            add(&mut errors, "policy_mismatch");
        }
    }
    if let Some(expected) = context.get("inputs") {
        if !is_null(expected) {
            let receipt_inputs = receipt.get("inputs").and_then(as_arr).unwrap();
            let mut expected_pairs: Vec<(String, String)> = Vec::new();
            if let Some(arr) = as_arr(expected) {
                for item in arr {
                    if let Some(map) = as_obj(item) {
                        if let (Some(r), Some(d)) = (
                            map.get("ref").and_then(as_str),
                            map.get("digest").and_then(as_str),
                        ) {
                            expected_pairs.push((r.to_string(), d.to_string()));
                        }
                    }
                }
            } else if let Some(map) = as_obj(expected) {
                for (k, v) in map {
                    if let Some(d) = as_str(v) {
                        expected_pairs.push((k.clone(), d.to_string()));
                    }
                }
            }
            for (reference, digest) in expected_pairs {
                let found = receipt_inputs
                    .iter()
                    .filter_map(as_obj)
                    .find(|map| map.get("ref").and_then(as_str) == Some(reference.as_str()));
                match found {
                    None => add(&mut errors, "missing_input"),
                    Some(map) => {
                        if map.get("digest").and_then(as_str) != Some(digest.as_str()) {
                            add(&mut errors, "mismatched_input");
                        }
                    }
                }
            }
        }
    }
    errors
}

fn evaluate(fixture: &BTreeMap<String, Json>) -> (String, bool, Vec<String>) {
    let context = fixture
        .get("context")
        .and_then(as_obj)
        .cloned()
        .unwrap_or_default();
    let errors = validate(fixture.get("receipt"), &context);
    if !errors.is_empty() {
        return ("incomplete".into(), false, errors.into_iter().collect());
    }
    let mut reasons = BTreeSet::new();
    let mut requirements: Vec<(String, bool, bool)> = Vec::new();
    if let Some(entries) = fixture.get("requiredPredicates").and_then(as_arr) {
        for entry in entries {
            match entry {
                Json::Str(id) => requirements.push((id.clone(), false, false)),
                Json::Obj(map) => {
                    if let Some(id) = map.get("id").and_then(as_str) {
                        let optional = matches!(map.get("optional"), Some(Json::Bool(true)))
                            || matches!(map.get("applies"), Some(Json::Bool(false)));
                        let approval = matches!(map.get("approval"), Some(Json::Bool(true)));
                        requirements.push((id.to_string(), optional, approval));
                    } else {
                        add(&mut reasons, "invalid_requirement");
                    }
                }
                _ => add(&mut reasons, "invalid_requirement"),
            }
        }
    }
    let receipt = as_obj(fixture.get("receipt").unwrap()).unwrap();
    let mut predicates: BTreeMap<String, String> = BTreeMap::new();
    let mut duplicates: BTreeSet<String> = BTreeSet::new();
    if let Some(results) = receipt.get("results").and_then(as_arr) {
        for result in results.iter().filter_map(as_obj) {
            let id = as_str(result.get("id").unwrap_or(&Json::Null))
                .unwrap_or("")
                .to_string();
            let outcome = as_str(result.get("result").unwrap_or(&Json::Null))
                .unwrap_or("")
                .to_string();
            if predicates.contains_key(&id) {
                duplicates.insert(id);
            } else {
                predicates.insert(id, outcome);
            }
        }
    }
    let mut failed = false;
    let mut incomplete = !reasons.is_empty();
    let mut approval_needed = matches!(fixture.get("approvalRequired"), Some(Json::Bool(true)));
    for (id, optional, approval) in &requirements {
        if *optional {
            continue;
        }
        if duplicates.contains(id) {
            add(&mut reasons, "duplicate_predicate");
            incomplete = true;
            continue;
        }
        let Some(outcome) = predicates.get(id) else {
            add(&mut reasons, "missing_required_predicate");
            incomplete = true;
            continue;
        };
        match outcome.as_str() {
            "pass" => {
                if *approval {
                    approval_needed = true;
                }
            }
            "fail" => {
                add(&mut reasons, "required_predicate_failed");
                failed = true;
            }
            "unknown" => {
                add(&mut reasons, "unknown_required_predicate");
                incomplete = true;
            }
            "error" => {
                add(&mut reasons, "error_required_predicate");
                incomplete = true;
            }
            "not_applicable" => {
                add(&mut reasons, "not_applicable_required_predicate");
                incomplete = true;
            }
            _ => {
                add(&mut reasons, "invalid_result");
                incomplete = true;
            }
        }
    }
    for _ in &duplicates {
        add(&mut reasons, "duplicate_predicate");
        incomplete = true;
    }
    let approved = matches!(fixture.get("approved"), Some(Json::Bool(true)));
    let decision = if failed {
        "deny"
    } else if incomplete {
        "incomplete"
    } else if approval_needed && !approved {
        "requires_approval"
    } else {
        "allow"
    };
    (
        decision.to_string(),
        decision == "allow",
        reasons.into_iter().collect(),
    )
}

fn main() {
    let file = match env::args().nth(1) {
        Some(file) => file,
        None => {
            eprintln!("Usage: readiness-assessor <fixture.json>");
            process::exit(2);
        }
    };
    let text = match fs::read_to_string(&file) {
        Ok(text) => text,
        Err(error) => {
            eprintln!("read {}: {}", file, error);
            process::exit(2);
        }
    };
    let parsed = match parse_json(&text) {
        Ok(value) => value,
        Err(error) => {
            eprintln!("parse {}: {}", file, error);
            process::exit(2);
        }
    };
    let fixture = as_obj(&parsed).unwrap_or_else(|| {
        eprintln!("fixture must be an object");
        process::exit(2);
    });
    let (decision, ready, codes) = evaluate(fixture);
    let quoted: Vec<String> = codes.iter().map(|code| format!("\"{}\"", code)).collect();
    println!(
        "{{\"decision\":\"{}\",\"ready\":{},\"reason_codes\":[{}]}}",
        decision,
        ready,
        quoted.join(",")
    );
}
