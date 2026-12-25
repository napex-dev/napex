// Matcher.hitEnd and requireEnd: what each search read at the end of the input, over patterns that need characters no other part of them names, and three or more of them.
List<String> patterns = new List<String>{
    'abc', 'abcd', 'a|ab', 'ab|a', 'abc|b', 'b|abc', 'a*', 'a+', 'a?', 'a*?', 'a+?', 'a??', 'a{3}', 'a{2,3}', 'a{2,}', 'a{2,3}?',
    '(ab)+', '(ab)*c', '(?:a|bc)d', '(a|ab)c', 'x[^a0 ]', '\\p{Punct}{2}', 'x\\p{Upper}', 'a\\d{3}', '.*', '.+b', '.*?b', 'a.c',
    '(a*)*', '(a|b)*abb', 'a$', '$', 'a*$', '(a$|b)', 'a\\z', '\\z', '(?m)a$', '(?i)ABC', 'a++b', '(?>a|ab)c', 'a*+', '(a)\\1',
    '(ab)\\1\\1', '(a*)b\\1', 'x*abc', '[a-z&&[^aeiou]]{2}', 'foo|bar', '(?:x(?:yz)?)+w', 'colou?r', 'a(?:bcde)?', '(?:a?){3}b',
    '(?i)(a)\\1', 'a\\sb'
};
List<String> inputs = new List<String>{ '', 'a', 'ab', 'abc', 'aab', 'aaaa', 'b', 'x', 'xab', 'xyz', 'a\n', 'a\r\n', 'a\nb', 'abab', 'ba', 'colo', 'A', 'a1' };
for (String p : patterns) {
    Pattern compiled = Pattern.compile(p);
    for (String mode : new List<String>{ 'find', 'matches', 'lookingAt', 'again' }) {
        List<String> row = new List<String>();
        for (String input : inputs) {
            Matcher m = compiled.matcher(input);
            Boolean found = mode == 'matches' ? m.matches() : mode == 'lookingAt' ? m.lookingAt() : m.find();
            if (mode == 'again') found = m.find();
            row.add((found ? '1' : '0') + (m.hitEnd() ? '1' : '0') + (m.requireEnd() ? '1' : '0'));
        }
        System.debug(mode + ' ' + p + ' ' + String.join(row, ' '));
    }
}
