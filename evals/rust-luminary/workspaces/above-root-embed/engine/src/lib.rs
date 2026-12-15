pub const EN: &str = include_str!(concat!(
    env!("CARGO_MANIFEST_DIR"),
    "/../localization/messages/en.json"
));

pub fn greeting() -> &'static str {
    EN
}

#[cfg(test)]
mod tests {
    #[test]
    fn reads_the_asset_above_the_cargo_root() {
        assert!(super::greeting().contains("greeting"));
    }
}
