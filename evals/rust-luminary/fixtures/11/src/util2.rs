/// Returns true when `text` is empty or contains only whitespace.
pub fn is_blank(text: &str) -> bool {
    text.chars().all(char::is_whitespace)
}

/// Returns `text` without a leading currency symbol.
pub fn strip_symbol(text: &str) -> &str {
    text.trim_start_matches(['€', '$', '£'])
}
