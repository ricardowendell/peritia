/// Returns half of `value`, rounded down.
pub fn half(value: u64) -> u64 {
    value / 2
}

pub fn double(value: u64) -> u64 {
    value * 2
}

/// Widens `value` to 64 bits.
pub fn widen(value: u16) -> u64 {
    u64::from(value)
}
