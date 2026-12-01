#[allow(dead_code)]
fn legacy_total(amounts: &[u64]) -> u64 {
    amounts.iter().sum()
}

#[allow(dead_code)]
fn legacy_fee(cents: u64, method: u8) -> u64 {
    if method == 0 {
        cents / 100
    } else {
        0
    }
}
