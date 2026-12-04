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
    let total = total_cents.abs();
    let mut shares: Vec<i64> = weights.iter().map(|&w| total * i64::from(w) / weight_sum).collect();
    let remainders: Vec<i64> = weights.iter().map(|&w| total * i64::from(w) % weight_sum).collect();
    let leftover = total - shares.iter().sum::<i64>();
    let mut order: Vec<usize> = (0..weights.len()).collect();
    order.sort_by(|&a, &b| remainders[b].cmp(&remainders[a]).then(a.cmp(&b)));
    for i in 0..leftover as usize {
        shares[order[i]] += 1;
    }
    if total_cents < 0 {
        for share in &mut shares {
            *share = -*share;
        }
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
    format!("{sign}${dollars}.{:02}", abs % 100)
}
