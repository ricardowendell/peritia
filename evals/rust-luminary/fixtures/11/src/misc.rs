use std::fs;
use std::io;

/// Parses an amount such as `12.34` into cents.
pub fn parse_amount(text: &str) -> Option<u64> {
    let (whole, fraction) = text.split_once('.')?;
    let whole: u64 = whole.parse().ok()?;
    let fraction: u64 = fraction.parse().ok()?;
    Some(whole * 100 + fraction)
}

/// Formats cents as an amount with two decimals.
pub fn format_cents(cents: u64) -> String {
    format!("{}.{:02}", cents / 100, cents % 100)
}

/// Clamps `value` into `low..=high`.
pub fn clamp(value: u64, low: u64, high: u64) -> u64 {
    value.clamp(low, high)
}

/// Reads the settings file at `path`.
pub fn read_settings(path: &str) -> io::Result<String> {
    fs::read_to_string(path)
}

/// Returns true when `sku` is a non-empty code of uppercase letters, digits and
/// hyphens.
pub fn valid_sku(sku: &str) -> bool {
    !sku.is_empty()
        && sku.chars().all(|character| {
            character.is_ascii_uppercase() || character.is_ascii_digit() || character == '-'
        })
}
