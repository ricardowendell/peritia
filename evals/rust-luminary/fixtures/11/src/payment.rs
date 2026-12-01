/// How a customer pays.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Method {
    /// Card payment.
    Card,
    /// Bank transfer.
    Transfer,
}

impl Method {
    /// Returns the fee in cents for `cents` paid this way.
    pub fn fee(self, cents: u64) -> u64 {
        match self {
            Self::Card => cents / 100,
            Self::Transfer => 0,
        }
    }
}
