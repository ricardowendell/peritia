/// Returns the tax in cents for `cents` at `basis_points`, rounded up.
pub fn tax(cents: u64, basis_points: u32) -> u64 {
    (cents * u64::from(basis_points)).div_ceil(10_000)
}
