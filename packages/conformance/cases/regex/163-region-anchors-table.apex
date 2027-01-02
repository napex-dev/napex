// What anchors, word boundaries and lookarounds see at the edges of a region, under each setting of transparent and anchoring bounds.
String bits(Matcher m) {
    return (m.hitEnd() ? '1' : '0') + (m.requireEnd() ? '1' : '0');
}
String ask(Pattern p, String text, Integer lower, Integer upper, Boolean transparent, Boolean anchoring) {
    String out = '';
    try {
        Matcher m = p.matcher(text);
        m.region(lower, upper).useTransparentBounds(transparent).useAnchoringBounds(anchoring);
        List<String> found = new List<String>();
        while (found.size() < 8 && m.find()) found.add(m.start() + '-' + m.end());
        out = 'f ' + String.join(found, ',');
        m.region(lower, upper);
        out += ' m' + (m.matches() ? '1' : '0');
        m.region(lower, upper);
        out += ' l' + (m.lookingAt() ? String.valueOf(m.end()) : '-');
    } catch (Exception e) {
        out += ' ' + e.getTypeName() + ' ' + e.getMessage();
    }
    return out;
}
List<String> texts = new List<String>{ 'xxaaxx', 'aaxx', 'xxaa', '  aa  ', ',,a,,,', 'xxa\nxx', 'xxaa\nx', 'xxaax\n', 'xxa\r\nx', 'xxaa\r\n', 'x\naaxx', 'xxaaa\n' };
List<Integer> lowers = new List<Integer>{ 2, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2 };
List<Integer> uppers = new List<Integer>{ 4, 2, 4, 4, 3, 4, 4, 4, 4, 4, 4, 4 };
List<String> patterns = new List<String>{ '^', '$', '\\A', '\\z', '\\Z', '\\G', '\\Ga', '(?m)^', '(?m)$', '\\b', '\\B', '(?=a)', '(?!a)', '(?<=a)', '(?<!a)', '(?=x)', '(?<=x)', 'a(?=[,]|$)', 'a(?=$)', '(?=.$)', '(?<=^a)', '(?<=^)a', '(?<!^)a', '(?<=\\Aa)a', 'a(?=\\z)', 'a(?!$)' };
for (String written : patterns) {
    Pattern p;
    try {
        p = Pattern.compile(written);
    } catch (Exception e) {
        System.debug(written + ' ' + e.getTypeName() + ' ' + e.getMessage());
        continue;
    }
    for (Integer setting = 0; setting < 4; setting++) {
        List<String> row = new List<String>();
        for (Integer i = 0; i < texts.size(); i++) row.add(ask(p, texts[i], lowers[i], uppers[i], setting > 1, Math.mod(setting, 2) == 1));
        System.debug(written + ' T' + (setting > 1 ? '1' : '0') + 'A' + Math.mod(setting, 2) + ': ' + String.join(row, ' | '));
    }
}
