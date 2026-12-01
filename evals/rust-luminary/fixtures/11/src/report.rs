/// Formats a one-line summary of an invoice run.
pub fn summary(count: usize, total_cents: u64) -> String {
    format!("{count} invoices, {total_cents} cents")
}
