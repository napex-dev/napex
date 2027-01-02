// hitEnd and requireEnd of patterns with lookarounds, word boundaries and anchors, without a region and in one under each setting of transparent and anchoring bounds.
String bits(Matcher m, Boolean found) {
    return (found ? m.start() + '-' + m.end() : '-') + ' ' + (m.hitEnd() ? '1' : '0') + (m.requireEnd() ? '1' : '0');
}
String ask(Pattern p, String text, Integer lower, Integer upper, Boolean transparent, Boolean anchoring) {
    try {
        Matcher m = p.matcher(text);
        if (transparent != null) m.region(lower, upper).useTransparentBounds(transparent).useAnchoringBounds(anchoring);
        String out = 'f ' + bits(m, m.find());
        out += ', ' + bits(m, m.find());
        if (transparent == null) m.reset(); else m.region(lower, upper);
        out += ' m ' + bits(m, m.matches());
        if (transparent == null) m.reset(); else m.region(lower, upper);
        out += ' l ' + bits(m, m.lookingAt());
        return out;
    } catch (Exception e) {
        return e.getTypeName() + ' ' + e.getMessage();
    }
}
List<String> texts = new List<String>{ 'aa', 'aaxx', 'aaaa', 'aa  ', 'aa,x', 'aa\nx', 'aax\n', 'a\nxx', 'aabc' };
List<String> patterns = new List<String>{ 'a$', 'a\\z', 'a\\Z', '(?m)a$', '^a', 'a\\b', 'a\\B', '\\ba', 'a(?=a)', 'a(?=x)', 'a(?=xx)', 'a(?=abc)', 'a(?!b)', 'a(?!$)', 'a(?=$)', 'a(?=[,]|$)', 'aa(?=[\\s,]|$)', 'a(?=.$)', '(?<=a)a', '(?<!x)a', '(?<=^a)', 'a(?<=aa)', 'aa(?=x)|a', 'a+(?=x)' };
for (String written : patterns) {
    Pattern p = Pattern.compile(written);
    List<String> plain = new List<String>();
    for (String text : new List<String>{ 'aa', 'aaxx', 'aaaa', 'aa  ', 'aa,x', 'aa\nx', 'aa\n', 'a', '' }) plain.add(ask(p, text, null, null, null, null));
    System.debug(written + ' plain: ' + String.join(plain, ' | '));
    for (Integer setting = 0; setting < 4; setting++) {
        List<String> row = new List<String>();
        for (String text : texts) row.add(ask(p, text, 0, 2, setting > 1, Math.mod(setting, 2) == 1));
        row.add(ask(p, 'xxaaxx', 2, 4, setting > 1, Math.mod(setting, 2) == 1));
        System.debug(written + ' T' + (setting > 1 ? '1' : '0') + 'A' + Math.mod(setting, 2) + ': ' + String.join(row, ' | '));
    }
}
