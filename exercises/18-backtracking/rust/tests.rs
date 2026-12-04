mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn strings(items: &[&str]) -> Vec<String> {
    items.iter().map(|s| s.to_string()).collect()
}

fn check_strictly_increasing<T: Ord + std::fmt::Debug>(lists: &[Vec<T>]) {
    for (i, pair) in lists.windows(2).enumerate() {
        check(pair[0] < pair[1], &format!("entries {} and {} are out of order or repeated", i, i + 1));
    }
}

fn main() {
    let mut t = Suite::new();
    t.test("bundles: budget 0 is one empty bundle", || eq(bundles(&[3, 5], 0), vec![vec![]]));
    t.test("bundles: nothing fits", || {
        eq_msg("odd budget, even prices", bundles(&[4, 6], 5), vec![]);
        eq_msg("every price is above the budget", bundles(&[7], 3), vec![]);
    });
    t.test("bundles: a single price", || eq(bundles(&[3], 9), vec![vec![3, 3, 3]]));
    t.test("bundles: the classic example", || {
        eq(bundles(&[2, 3, 6, 7], 7), vec![vec![2, 2, 3], vec![7]])
    });
    t.test("bundles: prices in any order", || {
        eq(bundles(&[5, 2, 3], 8), vec![vec![2, 2, 2, 2], vec![2, 3, 3], vec![3, 5]])
    });
    t.test("bundles: lexicographic order", || {
        eq(bundles(&[1, 2, 3], 4), vec![vec![1, 1, 1, 1], vec![1, 1, 2], vec![1, 3], vec![2, 2]])
    });
    t.test("bundles: a bigger menu", || {
        let got = bundles(&[2, 3, 5, 7], 40);
        eq_msg("number of bundles", got.len(), 90);
        eq_msg("first bundle", got[0].clone(), vec![2; 20]);
        eq_msg("last bundle", got[got.len() - 1].clone(), vec![5, 7, 7, 7, 7, 7]);
        for bundle in &got {
            eq_msg(&format!("total of {bundle:?}"), bundle.iter().sum::<u32>(), 40);
            check(bundle.windows(2).all(|w| w[0] <= w[1]), &format!("{bundle:?} is not ascending"));
        }
        check_strictly_increasing(&got);
    });
    t.test("orderings: no items", || eq(orderings(&[]), vec![Vec::<&str>::new()]));
    t.test("orderings: one item", || eq(orderings(&["pizza"]), vec![vec!["pizza"]]));
    t.test("orderings: three items in lexicographic order", || {
        eq(
            orderings(&["pizza", "noodles", "curry"]),
            vec![
                vec!["curry", "noodles", "pizza"],
                vec!["curry", "pizza", "noodles"],
                vec!["noodles", "curry", "pizza"],
                vec!["noodles", "pizza", "curry"],
                vec!["pizza", "curry", "noodles"],
                vec!["pizza", "noodles", "curry"],
            ],
        )
    });
    t.test("orderings: items that are prefixes of each other", || {
        eq(
            orderings(&["ab", "a", "b"]),
            vec![
                vec!["a", "ab", "b"],
                vec!["a", "b", "ab"],
                vec!["ab", "a", "b"],
                vec!["ab", "b", "a"],
                vec!["b", "a", "ab"],
                vec!["b", "ab", "a"],
            ],
        )
    });
    t.test("orderings: seven items", || {
        let got = orderings(&["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"]);
        eq_msg("number of orderings", got.len(), 5040);
        eq_msg("first", got[0].clone(), vec!["dumplings", "kebab", "naan", "pie", "rice", "soup", "tea"]);
        eq_msg("last", got[got.len() - 1].clone(), vec!["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"]);
        check_strictly_increasing(&got);
    });
    t.test("split: a single word", || eq(split_phrase("pizza", &["pizza", "pie"]), strings(&["pizza"])));
    t.test("split: two ways", || {
        eq(
            split_phrase("catsanddog", &["cat", "cats", "and", "sand", "dog"]),
            strings(&["cat sand dog", "cats and dog"]),
        )
    });
    t.test("split: results are sorted", || {
        eq(
            split_phrase("pineapplepenapple", &["apple", "pen", "applepen", "pine", "pineapple"]),
            strings(&["pine apple pen apple", "pine applepen apple", "pineapple pen apple"]),
        )
    });
    t.test("split: words can repeat", || {
        eq(split_phrase("noodlesnoodles", &["noodles"]), strings(&["noodles noodles"]));
        eq(split_phrase("aaaa", &["a", "aa"]), strings(&["a a a a", "a a aa", "a aa a", "aa a a", "aa aa"]));
    });
    t.test("split: no way to split", || {
        eq(split_phrase("catsandog", &["cat", "cats", "and", "sand", "dog"]), Vec::<String>::new());
        eq_msg("empty dictionary", split_phrase("pizza", &[]), Vec::<String>::new());
    });
    t.test("split: 10,946 ways", || {
        let got = split_phrase(&"a".repeat(20), &["a", "aa"]);
        eq_msg("number of splits", got.len(), 10_946);
        eq_msg("first", got[0].clone(), vec!["a"; 20].join(" "));
        eq_msg("last", got[got.len() - 1].clone(), vec!["aa"; 10].join(" "));
    });
    t.test("split: 40 a's and a b, no answer, within 1 s", || {
        let text = format!("{}b", "a".repeat(40));
        let got = within(1000, "splitting 40 a's and a b", || split_phrase(&text, &["a", "aa", "aaa", "aaaa"]));
        eq(got, Vec::<String>::new());
    });
    t.run();
}
