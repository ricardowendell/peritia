/// How a customer pays.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Method {
    /// Card payment.
    Card,
    /// Bank transfer.
    Transfer,
}

impl Method {
    /// Returns the label printed on a receipt.
    pub fn label(self) -> &'static str {
        match self {
            Self::Card => "card",
            Self::Transfer => "transfer",
        }
    }
}
