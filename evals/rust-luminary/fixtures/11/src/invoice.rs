/// One invoice with its line amounts, in cents.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Invoice {
    /// Amounts for the invoice lines.
    pub lines: Vec<u64>,
}

impl Invoice {
    /// Builds an invoice from line amounts.
    pub fn new(lines: Vec<u64>) -> Self {
        Self { lines }
    }

    /// Returns the total after tax less any discount.
    pub fn total(&self, tax_basis_points: u32, discount_percent: u8) -> u64 {
        let subtotal: u64 = self.lines.iter().sum();
        let tax = subtotal * u64::from(tax_basis_points) / 10_000;
        let gross = subtotal + tax;
        gross - gross * u64::from(discount_percent) / 100
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_invoice_totals_its_lines() {
        let invoice = Invoice::new(vec![1000, 500]);
        assert_eq!(invoice.total(2000, 10), 1620);
    }
}
