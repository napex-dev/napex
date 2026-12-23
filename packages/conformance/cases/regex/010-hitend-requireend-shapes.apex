List<List<String>> cases = new List<List<String>>{
    new List<String>{ 'a|ab', 'ab', 'find' },
    new List<String>{ 'ab|a', 'ab', 'find' },
    new List<String>{ 'a|abc', 'ab', 'find' },
    new List<String>{ '(ab)+', 'abab', 'find' },
    new List<String>{ '(ab)+', 'aba', 'find' },
    new List<String>{ 'a*?', 'aaa', 'find' },
    new List<String>{ 'a+?', 'aaa', 'find' },
    new List<String>{ 'a{2,3}', 'aaaa', 'find' },
    new List<String>{ 'a{2,3}', 'aa', 'find' },
    new List<String>{ 'a?', 'a', 'find' },
    new List<String>{ 'a$', 'a\n', 'find' },
    new List<String>{ 'a$', 'ab', 'find' },
    new List<String>{ '.', 'a', 'find' },
    new List<String>{ '.*', 'abc', 'find' },
    new List<String>{ '[a-c]+', 'abcd', 'find' },
    new List<String>{ '[a-c]+', 'abc', 'find' },
    new List<String>{ '(a)\\1', 'aa', 'find' },
    new List<String>{ 'a|b', 'c', 'find' },
    new List<String>{ 'a|b', 'b', 'find' },
    new List<String>{ 'x', '', 'find' },
    new List<String>{ 'abc', 'abcabc', 'matches' },
    new List<String>{ 'a+', 'aaa', 'matches' },
    new List<String>{ 'a+', 'aaab', 'matches' },
    new List<String>{ 'a|ab', 'ab', 'matches' },
    new List<String>{ 'ab|a', 'a', 'matches' },
    new List<String>{ 'a*b', 'aaa', 'matches' },
    new List<String>{ 'a|ab', 'ab', 'lookingAt' },
    new List<String>{ 'a*', 'aaab', 'lookingAt' },
    new List<String>{ 'a*', 'aaa', 'lookingAt' }
};
for (List<String> c : cases) {
    Matcher m = Pattern.compile(c[0]).matcher(c[1]);
    Boolean r = c[2] == 'find' ? m.find() : c[2] == 'matches' ? m.matches() : m.lookingAt();
    System.debug(c[2] + ' ' + c[0].replace('|', ':') + ' ' + c[1].replace('\n', '\\n') + ' -> ' + r + ' ' + m.hitEnd() + ' ' + m.requireEnd());
}
Matcher g = Pattern.compile('a').matcher('aa');
while (g.find()) {
    System.debug('loop ' + g.hitEnd() + ' ' + g.requireEnd());
}
System.debug('after loop ' + g.hitEnd() + ' ' + g.requireEnd());
Matcher reg = Pattern.compile('a').matcher('xaxa');
reg.region(0, 2);
reg.find();
System.debug('region ' + reg.hitEnd() + ' ' + reg.requireEnd());
reg.find();
System.debug('region again ' + reg.hitEnd() + ' ' + reg.requireEnd());
