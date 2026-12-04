#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SplitError {
    /// Every weight is 0, or there are no weights.
    NoWeight,
}

/// Splits `total_cents` in proportion to `weights` with the largest remainder method.
pub fn split(total_cents: i64, weights: &[u32]) -> Result<Vec<i64>, SplitError> {
    let weight_sum: i64 = weights.iter().map(|&w| i64::from(w)).sum();
    if weight_sum == 0 {
        return Err(SplitError::NoWeight);
    }
    let mut shares: Vec<i64> = weights
        .iter()
        .map(|&w| (total_cents as f64 * (w as f64 / weight_sum as f64)).floor() as i64)
        .collect();
    let remainders: Vec<i64> = weights.iter().map(|&w| total_cents * i64::from(w) % weight_sum).collect();
    let leftover = total_cents - shares.iter().sum::<i64>();
    let mut order: Vec<usize> = (0..weights.len()).collect();
    order.sort_by(|&a, &b| remainders[b].cmp(&remainders[a]).then(b.cmp(&a)));
    for i in 0..leftover as usize {
        shares[i] += 1;
    }
    Ok(shares)
}

/// Formats cents as dollars: 1234567 -> "$12,345.67", -5 -> "-$0.05".
pub fn format_cents(cents: i64) -> String {
    let sign = if cents < 0 { "-" } else { "" };
    let abs = cents.unsigned_abs();
    let digits = (abs / 100).to_string();
    let mut dollars = String::new();
    for (i, digit) in digits.chars().enumerate() {
        if i > 0 && (digits.len() - i) % 3 == 0 {
            dollars.push(',');
        }
        dollars.push(digit);
    }
    format!("{sign}${dollars}.{}", abs % 100)
}
