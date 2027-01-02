// A streaming pattern of a public project over a pair of JSON that the end of a region cuts at every place, under the four settings of the bounds.
Pattern p = Pattern.compile('(?i)(?:"(?:(password|token))|(?<!\\\\)"(?<escapedKey>[^"\\\\]*+(?:\\\\[\\s\\S][^"\\\\]*+)++))"\\s*+:\\s*+(?:(?<scalar>"(?:[^"\\\\]++|\\\\[\\s\\S])*+"|-?\\d++(?:\\.\\d++)?+(?:[eE][+-]?+\\d++)?+|true|false|null)(?=[\\s,}\\]]|$)|(?<other>[\\s\\S]|$))');
String bits(Matcher m, Boolean found) {
    String at = '-';
    if (found) at = m.start() + '-' + m.end() + (m.group(3) != null ? 's' : '') + (m.group(4) != null ? 'o' + m.group(4).length() : '') + (m.group(2) != null ? 'k' : '');
    return at + ' ' + (m.hitEnd() ? '1' : '0') + (m.requireEnd() ? '1' : '0');
}
for (String text : new List<String>{ '{"token":"ab", "n":1}      ', '{"password" : -12.5e3}     ', '{"token":true}             ', '{"a\\"b":"c"}              ', '{"token":[1]}              ', '{"token":12x}              ' }) {
    System.debug(text);
    for (Integer upper = 1; upper <= 27; upper++) {
        if (upper > 20 && upper < 27) continue;
        List<String> row = new List<String>();
        for (Integer setting = 0; setting < 4; setting++) {
            Matcher m = p.matcher(text);
            m.region(1, Math.min(upper, text.length())).useTransparentBounds(setting > 1).useAnchoringBounds(Math.mod(setting, 2) == 1);
            String out = 'T' + (setting > 1 ? '1' : '0') + 'A' + Math.mod(setting, 2);
            try {
                out += ' f ' + bits(m, m.find());
                m.region(1, Math.min(upper, text.length()));
                out += ' l ' + bits(m, m.lookingAt());
            } catch (Exception e) {
                out += ' ' + e.getTypeName() + ' ' + e.getMessage();
            }
            row.add(out);
        }
        System.debug(upper + ': ' + String.join(row, ' | '));
    }
}
System.debug('no region');
for (String text : new List<String>{ '"token":"ab"', '"token":"ab",', '"token":"ab', '"token":"ab"x', '"token":', '"token":12', '"token":tru', '"token":"ab"\n', 'x"a\\"b":1 ' }) {
    Matcher m = p.matcher(text);
    String out = 'f ' + bits(m, m.find());
    m.reset();
    System.debug(text.replace('\n', '\\n') + ' ' + out + ' l ' + bits(m, m.lookingAt()));
}
