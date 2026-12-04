package main

type entry struct {
	word  string
	score int
}

func main() {
	withWords := func(entries ...entry) *Autocomplete {
		ac := NewAutocomplete()
		for _, e := range entries {
			ac.Add(e.word, e.score)
		}
		return ac
	}
	none := []string{}

	Test("a new autocomplete is empty", func() {
		ac := NewAutocomplete()
		EqualMsg(`CountPrefix("")`, ac.CountPrefix(""), 0)
		EqualMsg(`CountPrefix("a")`, ac.CountPrefix("a"), 0)
		EqualMsg(`Complete("", 5)`, ac.Complete("", 5), none)
		EqualMsg(`Complete("a", 5)`, ac.Complete("a", 5), none)
		EqualMsg(`Remove("ada")`, ac.Remove("ada"), false)
	})
	Test("countPrefix counts words under a prefix", func() {
		ac := withWords(entry{"ada", 5}, entry{"adam", 3}, entry{"grace", 9}, entry{"linus", 4})
		EqualMsg(`""`, ac.CountPrefix(""), 4)
		EqualMsg(`"a"`, ac.CountPrefix("a"), 2)
		EqualMsg(`"ada"`, ac.CountPrefix("ada"), 2)
		EqualMsg(`"adam"`, ac.CountPrefix("adam"), 1)
		EqualMsg(`"adamant"`, ac.CountPrefix("adamant"), 0)
		EqualMsg(`"grace"`, ac.CountPrefix("grace"), 1)
		EqualMsg(`"x"`, ac.CountPrefix("x"), 0)
	})
	Test("complete orders by score, highest first", func() {
		ac := withWords(entry{"linus", 4}, entry{"lin", 7}, entry{"linda", 9}, entry{"lisa", 1}, entry{"grace", 8})
		EqualMsg(`"li"`, ac.Complete("li", 10), []string{"linda", "lin", "linus", "lisa"})
		EqualMsg(`"lin"`, ac.Complete("lin", 10), []string{"linda", "lin", "linus"})
		EqualMsg(`""`, ac.Complete("", 2), []string{"linda", "grace"})
	})
	Test("ties are broken alphabetically", func() {
		ac := withWords(entry{"bob", 5}, entry{"bea", 5}, entry{"ben", 5}, entry{"bo", 6}, entry{"bill", 5},
			entry{"cart", 2}, entry{"car", 2}, entry{"care", 2})
		EqualMsg(`"b"`, ac.Complete("b", 10), []string{"bo", "bea", "ben", "bill", "bob"})
		EqualMsg(`"b", k = 3`, ac.Complete("b", 3), []string{"bo", "bea", "ben"})
		EqualMsg(`"car"`, ac.Complete("car", 3), []string{"car", "care", "cart"})
	})
	Test("complete returns at most k words", func() {
		ac := withWords(entry{"pizza", 1}, entry{"pasta", 2}, entry{"pho", 3}, entry{"poke", 4})
		EqualMsg("k = 2", ac.Complete("p", 2), []string{"poke", "pho"})
		EqualMsg("k = 0", ac.Complete("p", 0), none)
		EqualMsg("k = 10", ac.Complete("p", 10), []string{"poke", "pho", "pasta", "pizza"})
	})
	Test("a prefix can itself be a word", func() {
		ac := withWords(entry{"ada", 1}, entry{"adam", 2}, entry{"adams", 3})
		EqualMsg(`"ada"`, ac.Complete("ada", 5), []string{"adams", "adam", "ada"})
		EqualMsg(`"adam"`, ac.Complete("adam", 5), []string{"adams", "adam"})
		EqualMsg(`CountPrefix("adam")`, ac.CountPrefix("adam"), 2)
	})
	Test("adding an existing word replaces its score", func() {
		ac := withWords(entry{"pizza", 1}, entry{"pasta", 2}, entry{"pizza", 10})
		EqualMsg("after raising pizza", ac.Complete("p", 5), []string{"pizza", "pasta"})
		EqualMsg(`CountPrefix("p")`, ac.CountPrefix("p"), 2)
		ac.Add("pizza", 0)
		EqualMsg("after lowering pizza", ac.Complete("p", 5), []string{"pasta", "pizza"})
		EqualMsg(`CountPrefix("")`, ac.CountPrefix(""), 2)
	})
	Test("remove deletes a word", func() {
		ac := withWords(entry{"pizza", 1}, entry{"pasta", 2}, entry{"noodles", 3})
		EqualMsg(`Remove("pasta")`, ac.Remove("pasta"), true)
		EqualMsg(`CountPrefix("p")`, ac.CountPrefix("p"), 1)
		EqualMsg(`CountPrefix("")`, ac.CountPrefix(""), 2)
		EqualMsg(`Complete("p", 5)`, ac.Complete("p", 5), []string{"pizza"})
		EqualMsg(`Remove("pasta") again`, ac.Remove("pasta"), false)
	})
	Test("remove returns false for missing words and bare prefixes", func() {
		ac := withWords(entry{"noodles", 3})
		EqualMsg(`"noodle"`, ac.Remove("noodle"), false)
		EqualMsg(`"n"`, ac.Remove("n"), false)
		EqualMsg(`"noodless"`, ac.Remove("noodless"), false)
		EqualMsg(`"ramen"`, ac.Remove("ramen"), false)
		EqualMsg(`CountPrefix("")`, ac.CountPrefix(""), 1)
		EqualMsg(`Complete("n", 5)`, ac.Complete("n", 5), []string{"noodles"})
	})
	Test("removing a word keeps longer and shorter words", func() {
		ac := withWords(entry{"car", 1}, entry{"cart", 2}, entry{"carton", 3})
		EqualMsg(`Remove("cart")`, ac.Remove("cart"), true)
		EqualMsg(`Complete("car", 5)`, ac.Complete("car", 5), []string{"carton", "car"})
		EqualMsg(`CountPrefix("cart")`, ac.CountPrefix("cart"), 1)
		EqualMsg(`Remove("carton")`, ac.Remove("carton"), true)
		EqualMsg(`Complete("car", 5) after removing carton`, ac.Complete("car", 5), []string{"car"})
		EqualMsg(`CountPrefix("cart") after removing carton`, ac.CountPrefix("cart"), 0)
		EqualMsg(`Remove("car")`, ac.Remove("car"), true)
		EqualMsg(`CountPrefix("") at the end`, ac.CountPrefix(""), 0)
		EqualMsg(`Complete("", 5) at the end`, ac.Complete("", 5), none)
	})
	Test("a removed word can be added again", func() {
		ac := withWords(entry{"ramen", 5}, entry{"udon", 4})
		EqualMsg(`Remove("ramen")`, ac.Remove("ramen"), true)
		ac.Add("ramen", 2)
		EqualMsg(`CountPrefix("ramen")`, ac.CountPrefix("ramen"), 1)
		EqualMsg(`Complete("", 5)`, ac.Complete("", 5), []string{"udon", "ramen"})
	})
	Test("no match gives an empty list", func() {
		ac := withWords(entry{"grace", 1})
		EqualMsg(`"gracey"`, ac.Complete("gracey", 3), none)
		EqualMsg(`"x"`, ac.Complete("x", 3), none)
		EqualMsg(`CountPrefix("gracey")`, ac.CountPrefix("gracey"), 0)
		EqualMsg(`CountPrefix("gx")`, ac.CountPrefix("gx"), 0)
	})
	Test("scores can be zero or negative", func() {
		ac := withWords(entry{"ada", -5}, entry{"alan", 0}, entry{"ann", -1})
		EqualMsg("before remove", ac.Complete("a", 5), []string{"alan", "ann", "ada"})
		EqualMsg(`Remove("alan")`, ac.Remove("alan"), true)
		EqualMsg("after remove", ac.Complete("a", 5), []string{"ann", "ada"})
		EqualMsg(`CountPrefix("a")`, ac.CountPrefix("a"), 2)
	})
	Test("100,000 words, then 30,000 calls within 1 second", func() {
		// Seeded pseudo-random words: 4 to 8 letters, scores 0 to 999.
		state := 1
		next := func() int {
			state = state * 48271 % 2147483647
			return state
		}
		letter := func() byte { return byte('a' + next()%26) }
		ac := NewAutocomplete()
		words := make([]string, 0, 100_000)
		for range 100_000 {
			word := make([]byte, 4+next()%5)
			for j := range word {
				word[j] = letter()
			}
			ac.Add(string(word), next()%1000)
			words = append(words, string(word))
		}
		var removed, returned, hash, counted int
		Within(1000, "10,000 each of Remove, Complete and CountPrefix", func() {
			for i := range 10_000 {
				if ac.Remove(words[i*10]) {
					removed++
				}
			}
			for i := range 10_000 {
				length := 3
				if i%4 == 0 {
					length = 2
				}
				prefix := words[next()%100_000][:length]
				result := ac.Complete(prefix, 1+next()%10)
				returned += len(result)
				for _, word := range result {
					for j := 0; j < len(word); j++ {
						hash = (hash*31 + int(word[j])) % 1_000_000_007
					}
					hash = (hash*31 + 1) % 1_000_000_007
				}
			}
			for i := range 10_000 {
				prefix := ""
				if i%2 == 1 {
					prefix = string(letter())
				}
				counted += ac.CountPrefix(prefix)
			}
		})
		EqualMsg("removed, returned, hash of the completions, counted",
			[]int{removed, returned, hash, counted}, []int{9996, 45560, 233007502, 465128760})
		EqualMsg(`Complete("ab", 5) at the end`, ac.Complete("ab", 5),
			[]string{"abjdsuap", "abggccxs", "abfhrfwy", "abwqgtc", "abrw"})
	})
	RunTests()
}
