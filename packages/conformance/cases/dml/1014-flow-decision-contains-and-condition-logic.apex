// A Decision's Contains on texts (case, the empty and the null text on either side) and its custom condition logic.
List<String> texts = new List<String>{ 'xxABxx', 'ab', 'ab', 'ab', 'ab', '', null, null, '', 'zz', 'zz' };
List<String> parts = new List<String>{ 'ab', 'b', 'c', '', null, 'a', 'a', null, '', 'b', 'c' };
for (Integer i = 0; i < texts.size(); i++) {
    String[] row = new String[]{ texts[i], parts[i] };
    Flow.Interview.Sb_Cond_Decide f = new Flow.Interview.Sb_Cond_Decide(new Map<String, Object>{ 'vText' => row[0], 'vPart' => row[1] });
    try { f.start(); System.debug(row[0] + '/' + row[1] + ' ' + f.vOut); }
    catch (Exception e) { System.debug(row[0] + '/' + row[1] + ' ' + e.getTypeName()); }
}
