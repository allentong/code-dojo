from dojo import eq, run_tests, test, within
from solution import Autocomplete


def with_words(entries: list[tuple[str, int]]) -> Autocomplete:
    ac = Autocomplete()
    for word, score in entries:
        ac.add(word, score)
    return ac


def empty() -> None:
    ac = Autocomplete()
    eq(ac.count_prefix(""), 0, 'count_prefix("")')
    eq(ac.count_prefix("a"), 0, 'count_prefix("a")')
    eq(ac.complete("", 5), [], 'complete("", 5)')
    eq(ac.complete("a", 5), [], 'complete("a", 5)')
    eq(ac.remove("ada"), False, 'remove("ada")')


def count_prefix() -> None:
    ac = with_words([("ada", 5), ("adam", 3), ("grace", 9), ("linus", 4)])
    eq(ac.count_prefix(""), 4, '""')
    eq(ac.count_prefix("a"), 2, '"a"')
    eq(ac.count_prefix("ada"), 2, '"ada"')
    eq(ac.count_prefix("adam"), 1, '"adam"')
    eq(ac.count_prefix("adamant"), 0, '"adamant"')
    eq(ac.count_prefix("grace"), 1, '"grace"')
    eq(ac.count_prefix("x"), 0, '"x"')


def by_score() -> None:
    ac = with_words([("linus", 4), ("lin", 7), ("linda", 9), ("lisa", 1), ("grace", 8)])
    eq(ac.complete("li", 10), ["linda", "lin", "linus", "lisa"], '"li"')
    eq(ac.complete("lin", 10), ["linda", "lin", "linus"], '"lin"')
    eq(ac.complete("", 2), ["linda", "grace"], '""')


def ties() -> None:
    ac = with_words([("bob", 5), ("bea", 5), ("ben", 5), ("bo", 6), ("bill", 5), ("cart", 2), ("car", 2), ("care", 2)])
    eq(ac.complete("b", 10), ["bo", "bea", "ben", "bill", "bob"], '"b"')
    eq(ac.complete("b", 3), ["bo", "bea", "ben"], '"b", k = 3')
    eq(ac.complete("car", 3), ["car", "care", "cart"], '"car"')


def at_most_k() -> None:
    ac = with_words([("pizza", 1), ("pasta", 2), ("pho", 3), ("poke", 4)])
    eq(ac.complete("p", 2), ["poke", "pho"], "k = 2")
    eq(ac.complete("p", 0), [], "k = 0")
    eq(ac.complete("p", 10), ["poke", "pho", "pasta", "pizza"], "k = 10")


def prefix_is_word() -> None:
    ac = with_words([("ada", 1), ("adam", 2), ("adams", 3)])
    eq(ac.complete("ada", 5), ["adams", "adam", "ada"], '"ada"')
    eq(ac.complete("adam", 5), ["adams", "adam"], '"adam"')
    eq(ac.count_prefix("adam"), 2, 'count_prefix("adam")')


def replace_score() -> None:
    ac = with_words([("pizza", 1), ("pasta", 2), ("pizza", 10)])
    eq(ac.complete("p", 5), ["pizza", "pasta"], "after raising pizza")
    eq(ac.count_prefix("p"), 2, 'count_prefix("p")')
    ac.add("pizza", 0)
    eq(ac.complete("p", 5), ["pasta", "pizza"], "after lowering pizza")
    eq(ac.count_prefix(""), 2, 'count_prefix("")')


def remove_word() -> None:
    ac = with_words([("pizza", 1), ("pasta", 2), ("noodles", 3)])
    eq(ac.remove("pasta"), True, 'remove("pasta")')
    eq(ac.count_prefix("p"), 1, 'count_prefix("p")')
    eq(ac.count_prefix(""), 2, 'count_prefix("")')
    eq(ac.complete("p", 5), ["pizza"], 'complete("p", 5)')
    eq(ac.remove("pasta"), False, 'remove("pasta") again')


def remove_missing() -> None:
    ac = with_words([("noodles", 3)])
    eq(ac.remove("noodle"), False, '"noodle"')
    eq(ac.remove("n"), False, '"n"')
    eq(ac.remove("noodless"), False, '"noodless"')
    eq(ac.remove("ramen"), False, '"ramen"')
    eq(ac.count_prefix(""), 1, 'count_prefix("")')
    eq(ac.complete("n", 5), ["noodles"], 'complete("n", 5)')


def remove_keeps_others() -> None:
    ac = with_words([("car", 1), ("cart", 2), ("carton", 3)])
    eq(ac.remove("cart"), True, 'remove("cart")')
    eq(ac.complete("car", 5), ["carton", "car"], 'complete("car", 5)')
    eq(ac.count_prefix("cart"), 1, 'count_prefix("cart")')
    eq(ac.remove("carton"), True, 'remove("carton")')
    eq(ac.complete("car", 5), ["car"], 'complete("car", 5) after removing carton')
    eq(ac.count_prefix("cart"), 0, 'count_prefix("cart") after removing carton')
    eq(ac.remove("car"), True, 'remove("car")')
    eq(ac.count_prefix(""), 0, 'count_prefix("") at the end')
    eq(ac.complete("", 5), [], 'complete("", 5) at the end')


def add_again() -> None:
    ac = with_words([("ramen", 5), ("udon", 4)])
    eq(ac.remove("ramen"), True, 'remove("ramen")')
    ac.add("ramen", 2)
    eq(ac.count_prefix("ramen"), 1, 'count_prefix("ramen")')
    eq(ac.complete("", 5), ["udon", "ramen"], 'complete("", 5)')


def no_match() -> None:
    ac = with_words([("grace", 1)])
    eq(ac.complete("gracey", 3), [], '"gracey"')
    eq(ac.complete("x", 3), [], '"x"')
    eq(ac.count_prefix("gracey"), 0, 'count_prefix("gracey")')
    eq(ac.count_prefix("gx"), 0, 'count_prefix("gx")')


def low_scores() -> None:
    ac = with_words([("ada", -5), ("alan", 0), ("ann", -1)])
    eq(ac.complete("a", 5), ["alan", "ann", "ada"], "before remove")
    eq(ac.remove("alan"), True, 'remove("alan")')
    eq(ac.complete("a", 5), ["ann", "ada"], "after remove")
    eq(ac.count_prefix("a"), 2, 'count_prefix("a")')


def many_calls() -> None:
    # Seeded pseudo-random words: 4 to 8 letters, scores 0 to 999.
    state = 1

    def next_number() -> int:
        nonlocal state
        state = state * 48271 % 2147483647
        return state

    def letter() -> str:
        return chr(ord("a") + next_number() % 26)

    ac = Autocomplete()
    words: list[str] = []
    for _ in range(100_000):
        length = 4 + next_number() % 5
        word = "".join(letter() for _ in range(length))
        ac.add(word, next_number() % 1000)
        words.append(word)

    def calls() -> tuple[int, int, int, int]:
        removed = sum(1 for i in range(10_000) if ac.remove(words[i * 10]))
        returned = 0
        hash_ = 0
        for i in range(10_000):
            prefix = words[next_number() % 100_000][: 2 if i % 4 == 0 else 3]
            result = ac.complete(prefix, 1 + next_number() % 10)
            returned += len(result)
            for word in result:
                for ch in word:
                    hash_ = (hash_ * 31 + ord(ch)) % 1_000_000_007
                hash_ = (hash_ * 31 + 1) % 1_000_000_007
        counted = sum(ac.count_prefix("" if i % 2 == 0 else letter()) for i in range(10_000))
        return removed, returned, hash_, counted

    r = within(1000, "10,000 each of remove, complete and count_prefix", calls)
    eq(r, (9996, 45560, 233007502, 465128760), "removed, returned, hash of the completions, counted")
    eq(ac.complete("ab", 5), ["abjdsuap", "abggccxs", "abfhrfwy", "abwqgtc", "abrw"], 'complete("ab", 5) at the end')


test("a new autocomplete is empty", empty)
test("countPrefix counts words under a prefix", count_prefix)
test("complete orders by score, highest first", by_score)
test("ties are broken alphabetically", ties)
test("complete returns at most k words", at_most_k)
test("a prefix can itself be a word", prefix_is_word)
test("adding an existing word replaces its score", replace_score)
test("remove deletes a word", remove_word)
test("remove returns false for missing words and bare prefixes", remove_missing)
test("removing a word keeps longer and shorter words", remove_keeps_others)
test("a removed word can be added again", add_again)
test("no match gives an empty list", no_match)
test("scores can be zero or negative", low_scores)
test("100,000 words, then 30,000 calls within 1 second", many_calls)

run_tests()
