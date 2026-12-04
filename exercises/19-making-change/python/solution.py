def fewest_coins(coins: list[int], amount: int) -> int:
    """The fewest coins that add up to exactly `amount`, or -1 if no
    combination works. Each denomination can be used any number of times."""
    unreachable = amount + 1  # more coins than any real answer can need
    fewest = [0] + [unreachable] * amount
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                fewest[a] = min(fewest[a], fewest[a - coin] + 1)
    return -1 if fewest[amount] == unreachable else fewest[amount]


def ways_to_pay(coins: list[int], amount: int) -> int:
    """How many combinations of coins add up to exactly `amount`. Order
    doesn't matter, so 1 + 2 and 2 + 1 count once."""
    ways = [1] + [0] * amount
    # Coins in the outer loop: every combination is built in one coin order, so it is counted once.
    for coin in coins:
        for a in range(coin, amount + 1):
            ways[a] += ways[a - coin]
    return ways[amount]


def best_schedule(payouts: list[int]) -> int:
    """The largest total payout from slots where no two picked slots are
    adjacent."""
    best = 0  # best total using the slots seen so far
    best_before = 0  # best total without the most recent slot
    for payout in payouts:
        best, best_before = max(best, best_before + payout), best
    return best
