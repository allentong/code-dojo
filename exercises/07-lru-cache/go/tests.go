package main

func main() {
	// has reports whether key is cached. Like any Get, a hit refreshes the key.
	has := func(c *LRUCache[string, int], key string) bool {
		_, ok := c.Get(key)
		return ok
	}

	Test("get on an empty cache misses", func() {
		c := NewLRUCache[string, int](2)
		v, ok := c.Get("a")
		Equal(ok, false)
		Equal(v, 0)
		Equal(c.Len(), 0)
	})
	Test("put then get", func() {
		c := NewLRUCache[string, int](2)
		c.Put("a", 1)
		v, ok := c.Get("a")
		Equal(ok, true)
		Equal(v, 1)
		Equal(c.Len(), 1)
	})
	Test("put updates an existing key", func() {
		c := NewLRUCache[string, int](2)
		c.Put("a", 1)
		c.Put("a", 2)
		v, _ := c.Get("a")
		Equal(v, 2)
		Equal(c.Len(), 1)
	})
	Test("evicts the least recently used key", func() {
		c := NewLRUCache[string, int](2)
		c.Put("a", 1)
		c.Put("b", 2)
		c.Put("c", 3)
		EqualMsg("a present", has(c, "a"), false)
		EqualMsg("b present", has(c, "b"), true)
		EqualMsg("c present", has(c, "c"), true)
		Equal(c.Len(), 2)
	})
	Test("get refreshes a key", func() {
		c := NewLRUCache[string, int](2)
		c.Put("a", 1)
		c.Put("b", 2)
		c.Get("a")
		c.Put("c", 3)
		EqualMsg("b present", has(c, "b"), false)
		EqualMsg("a present", has(c, "a"), true)
		EqualMsg("c present", has(c, "c"), true)
	})
	Test("put refreshes a key", func() {
		c := NewLRUCache[string, int](2)
		c.Put("a", 1)
		c.Put("b", 2)
		c.Put("a", 10)
		c.Put("c", 3)
		EqualMsg("b present", has(c, "b"), false)
		v, ok := c.Get("a")
		EqualMsg("a present", ok, true)
		EqualMsg("a's value", v, 10)
	})
	Test("capacity 1", func() {
		c := NewLRUCache[string, int](1)
		c.Put("a", 1)
		c.Put("b", 2)
		EqualMsg("a present", has(c, "a"), false)
		v, ok := c.Get("b")
		EqualMsg("b present", ok, true)
		EqualMsg("b's value", v, 2)
		Equal(c.Len(), 1)
	})
	Test("size never exceeds capacity", func() {
		c := NewLRUCache[int, string](3)
		for k := range 10 {
			c.Put(k, "v")
			Check(c.Len() <= 3, "after %d puts Len() is %d; capacity is 3", k+1, c.Len())
		}
		Equal(c.Len(), 3)
		for k := range 10 {
			_, ok := c.Get(k)
			Check(ok == (k >= 7), "key %d: present is %v, expected %v", k, ok, k >= 7)
		}
	})
	Test("looking up a missing key changes nothing", func() {
		c := NewLRUCache[string, int](2)
		c.Put("a", 1)
		c.Put("b", 2)
		EqualMsg("x present", has(c, "x"), false)
		Equal(c.Len(), 2)
		c.Put("c", 3)
		EqualMsg("a present", has(c, "a"), false)
		EqualMsg("b present", has(c, "b"), true)
		EqualMsg("x present", has(c, "x"), false)
	})
	Test("200,000 operations on a 20,000-entry cache within 3 s", func() {
		c := NewLRUCache[int, int](20_000)
		state, hits, checksum := 1, 0, 0
		Within(3000, "200,000 operations", func() {
			for i := range 200_000 {
				state = state * 48_271 % 2_147_483_647
				k := state % 30_011
				if state%2 == 0 {
					c.Put(k, i)
				} else if v, ok := c.Get(k); ok {
					hits++
					checksum = (checksum + v) % 1_000_000_007
				}
			}
		})
		EqualMsg("hits", hits, 57_839)
		EqualMsg("checksum", checksum, 975_410_796)
		EqualMsg("Len()", c.Len(), 20_000)
	})
	RunTests()
}
