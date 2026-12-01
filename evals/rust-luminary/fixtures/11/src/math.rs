/// Rounds `cents` up to the next multiple of `unit`.
pub fn round_up(cents: u64, unit: u64) -> u64 {
    cents.div_ceil(unit) * unit
}
