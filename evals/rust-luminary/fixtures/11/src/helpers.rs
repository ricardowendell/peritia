/// Returns half of `value`, rounded down.
pub fn half(value: u64) -> u64 {
    value / 2
}

pub fn double(value: u64) -> u64 {
    value * 2
}

/// Returns `percent` of `cents`.
pub fn percent(cents: u64, percent: u8) -> u64 {
    cents * u64::from(percent) / 100
}
