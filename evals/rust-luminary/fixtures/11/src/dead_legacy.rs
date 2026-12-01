#[allow(dead_code)]
fn legacy_key(prefix: &str, sequence: u64) -> String {
    format!("{prefix}-{sequence:06}")
}

#[allow(dead_code)]
fn legacy_split(raw: &str) -> Vec<&str> {
    raw.split(':').collect()
}
