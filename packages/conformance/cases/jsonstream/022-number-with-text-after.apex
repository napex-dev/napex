// number with text after: say what the case shows, then show each value with System.debug, one per line.
for (String input : new List<String>{
  '30;', '30;67', '30;67;1234,5', '30a', '30abc', '30_', '30e', '30e+', '30ex', '30.', '30.x', '30"', '30-', '30+', '30:', '30/', '1.5;', '1.5abc', '1.5.', '1.5e', '1.5"', '1.5-', '1e5x', '-5;', '-5x', '-5e', '-5.', '-1.5"', '-1.5-', '0x1A', '30,5',
  '[1;2]', '[1;]', '[1;', '[1a]', '[1e]', '[1.]', '[1"]', '[1{]', '[1-]', '[1.5x]', '[-1;2]', '[[1;2]]', '{"a":1;}', '{"a":1;"b":2}', '{"a":1a}', '{"a":1e}', '{"a":1.}', '{"a":1"}', '{"a":1{}', '{"a":1-}', '{"a":-1.5;}', '{"a":1.5x}', '{"a":[1;2]}', '{"a":1;', '[{"a":1;}]'
}) {
  String out = '[' + input + '] ';
  try {
    JSONParser p = JSON.createParser(input);
    Integer guard = 0;
    while (p.nextToken() != null && guard++ < 20) {
      out += p.getCurrentToken() + ' ';
      if (p.getCurrentToken() == JSONToken.VALUE_NUMBER_INT || p.getCurrentToken() == JSONToken.VALUE_NUMBER_FLOAT) out += p.getText() + ' ';
    }
    out += 'END';
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
List<Integer> codes = new List<Integer>{ 1, 11, 12, 160, 233 };
for (Integer code = 33; code < 127; code++) codes.add(code);
for (Integer code : codes) {
  String c = String.fromCharArray(new List<Integer>{ code });
  if ((code >= 48 && code <= 57) || '{}[]'.contains(c)) continue;
  for (String input : new List<String>{ '30' + c, '[1' + c + ']', '{"a":1' + c + '}' }) {
    String out = code + ' [' + input.replace(c, '_C_') + '] ';
    try {
      JSONParser p = JSON.createParser(input);
      Integer guard = 0;
      while (p.nextToken() != null && guard++ < 20) {
        out += p.getCurrentToken() + ' ';
        if (p.getCurrentToken() == JSONToken.VALUE_NUMBER_INT || p.getCurrentToken() == JSONToken.VALUE_NUMBER_FLOAT) out += p.getText() + ' ';
      }
      out += 'END';
    } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
    System.debug(out);
  }
}
for (String input : new List<String>{ '30;67', '1.5', '1.5abc', '-1.7', '[1.5]' }) {
  String out = 'readValueAs [' + input + '] ';
  try {
    JSONParser p = JSON.createParser(input);
    p.nextToken();
    out += String.valueOf(p.readValueAs(input.startsWith('[') ? List<Integer>.class : Integer.class)) + ' ';
    out += String.valueOf(p.nextToken());
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
