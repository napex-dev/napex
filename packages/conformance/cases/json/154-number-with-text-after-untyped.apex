// number with text after untyped: say what the case shows, then show each value with System.debug, one per line.
for (String input : new List<String>{
  '30;', '30;67', '30;67;1234,5', '30a', '30abc', '30_', '30e', '30e+', '30ex', '30.', '30.x', '30"', '30{', '30[', '30-', '30+', '30:', '30/', '1.5;', '1.5abc', '1.5.', '1.5e', '1.5"', '1.5{', '1.5-', '1e5x', '-5;', '-5x', '-5e', '-5.', '-1.5"', '-1.5{', '-1.5-', '0x1A', '30}', '30]', '30,5',
  '[1;2]', '[1;]', '[1;', '[1a]', '[1e]', '[1.]', '[1"]', '[1{]', '[1-]', '[1.5x]', '[-1;2]', '[[1;2]]', '{"a":1;}', '{"a":1;"b":2}', '{"a":1a}', '{"a":1e}', '{"a":1.}', '{"a":1"}', '{"a":1{}', '{"a":1-}', '{"a":-1.5;}', '{"a":1.5x}', '{"a":[1;2]}', '{"a":1;', '[{"a":1;}]'
}) {
  String out = '[' + input + '] ';
  try {
    Object o = JSON.deserializeUntyped(input);
    out += (o instanceof Integer ? 'Integer ' : o instanceof Decimal ? 'Decimal ' : '') + o;
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
List<Integer> codes = new List<Integer>{ 1, 11, 12, 160, 233 };
for (Integer code = 33; code < 127; code++) codes.add(code);
for (Integer code : codes) {
  if (code >= 48 && code <= 57) continue;
  String c = String.fromCharArray(new List<Integer>{ code });
  for (String input : new List<String>{ '30' + c, '[1' + c + ']', '{"a":1' + c + '}' }) {
    String out = code + ' [' + input.replace(c, '_C_') + '] ';
    try {
      out += String.valueOf(JSON.deserializeUntyped(input));
    } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
    System.debug(out);
  }
}
