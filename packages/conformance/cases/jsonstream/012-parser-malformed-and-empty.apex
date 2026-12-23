List<String> inputs = new List<String>{
  '', ' ', '{"a"', '{"a":', '{"a":1,', '{"a" 1}', '{a:1}', '[1,]', '[1 2]', 'nope', 'tru', '"abc', '{"a":"b', '{,}', '[,1]', '1 2', '{}{}', '{"a":1,,"b":2}', '\'x\'', '01', '-', '1.', '.5', 'nul', '{"a":tru}', '"a\\qb"', '{"a":"\\u12"}'
};
for (String input : inputs) {
  String out = '[' + input + '] ';
  try {
    JSONParser p = JSON.createParser(input);
    Integer guard = 0;
    while (p.nextToken() != null && guard++ < 20) { out += p.getCurrentToken() + ' '; }
    out += 'END';
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
try { JSON.createParser(null); } catch (Exception e) { System.debug('null ' + e.getTypeName() + ': ' + e.getMessage()); }
JSONParser e1 = JSON.createParser('');
try { System.debug(e1.nextToken()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(e1.nextToken()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(e1.hasCurrentToken());
JSONParser e2 = JSON.createParser('{"a":1,');
e2.nextToken(); e2.nextToken(); e2.nextToken();
try { System.debug(e2.nextToken()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(e2.getCurrentToken());
