/// Returns true when `text` has no visible characters.
pub fn is_blank(text: &str) -> bool {
    text.trim().is_empty()
}

/// Joins two path fragments with one slash.
pub fn join(left: &str, right: &str) -> String {
    format!(
        "{}/{}",
        left.trim_end_matches('/'),
        right.trim_start_matches('/')
    )
}
