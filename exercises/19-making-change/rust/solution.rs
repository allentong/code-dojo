pub fn fewest_coins(coins: &[usize], amount: usize) -> i32 {
    // fewest[a] is the fewest coins that make a, or None while a is unreachable.
    let mut fewest: Vec<Option<i32>> = vec![None; amount + 1];
    fewest[0] = Some(0);
    for a in 1..=amount {
        fewest[a] = coins
            .iter()
            .filter(|&&coin| coin <= a)
            .filter_map(|&coin| fewest[a - coin])
            .min()
            .map(|count| count + 1);
    }
    fewest[amount].unwrap_or(-1)
}

pub fn ways_to_pay(coins: &[usize], amount: usize) -> i64 {
    let mut ways = vec![0i64; amount + 1];
    ways[0] = 1;
    // Coins in the outer loop: every combination is built in one coin order, so it is counted once.
    for &coin in coins {
        for a in coin..=amount {
            ways[a] += ways[a - coin];
        }
    }
    ways[amount]
}

pub fn best_schedule(payouts: &[i64]) -> i64 {
    let mut best = 0; // best total using the slots seen so far
    let mut best_before = 0; // best total without the most recent slot
    for &payout in payouts {
        let next = best.max(best_before + payout);
        best_before = best;
        best = next;
    }
    best
}
