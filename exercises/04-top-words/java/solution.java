import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

record WordCount(String word, int count) {}

final class Solution {
    private static final Pattern WORD = Pattern.compile("[A-Za-z]+");

    static List<WordCount> topWords(String text, int k) {
        Map<String, Integer> counts = WORD.matcher(text).results()
                .map(MatchResult::group)
                .collect(Collectors.toMap(w -> w.toLowerCase(Locale.ROOT), w -> 1, Integer::sum));
        return counts.entrySet().stream()
                .map(e -> new WordCount(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingInt(WordCount::count).reversed().thenComparing(WordCount::word))
                .limit(k)
                .toList();
    }
}
