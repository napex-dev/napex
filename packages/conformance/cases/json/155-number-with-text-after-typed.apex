// number with text after typed: say what the case shows, then show each value with System.debug, one per line.
public class Row {
  public Integer a;
  public String b;
  public Map<String, Object> m;
}
void read(String input, Type t, Boolean strict) {
  String out = '[' + input + '] ' + t.getName() + (strict ? ' strict ' : ' ');
  try {
    Object o = strict ? JSON.deserializeStrict(input, t) : JSON.deserialize(input, t);
    out += String.valueOf(o);
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
for (String input : new List<String>{ '30;67', '30;67;1234,5', '1.5abc', '-5x', '30"', '30{', '30-', '30e', '30.' }) {
  for (Type t : new List<Type>{ Integer.class, Decimal.class, List<Integer>.class, List<Row>.class, Row.class, Map<String, Object>.class }) read(input, t, false);
}
for (Type t : new List<Type>{ String.class, Long.class, Double.class, Object.class, Set<Integer>.class }) read('30;67', t, false);
read('30;67', Integer.class, true);
read('30;67', List<Integer>.class, true);
read('30;67', Row.class, true);
for (String input : new List<String>{ '[1;2]', '[1;]', '[1a]', '[1.5x]', '[1e]', '[1.]', '[1"]', '[1{]', '[1-]' }) {
  read(input, List<Integer>.class, false);
}
for (String input : new List<String>{ '{"a":1;}', '{"a":1;"b":"x"}', '{"a":1a}', '{"a":1e}', '{"a":1.}', '{"a":1"}', '{"a":1{}', '{"a":1-}' }) {
  read(input, Row.class, false);
  read(input, Map<String, Object>.class, false);
}
read('[{"a":1;}]', List<Row>.class, false);
for (String input : new List<String>{ '30', '-1.5', '0' }) {
  read(input, Map<String, Object>.class, false);
  read(input, Map<String, Integer>.class, false);
  read(input, Map<Id, Object>.class, false);
  read(input, Map<Integer, Object>.class, false);
  read(input, Map<String, Object>.class, true);
}
read('[30]', List<Map<String, Object>>.class, false);
read('{"x":30}', Map<String, Map<String, Object>>.class, false);
read('{"m":30}', Row.class, false);
read('{"m":30,"a":1}', Row.class, true);
read('{"m":-1.5}', Row.class, false);
for (String input : new List<String>{ '1.5', '1.7', '-1.7', '2.5', '0.9', '1.0', '1e3', '1.55e1' }) {
  read(input, Integer.class, false);
  read(input, Long.class, false);
}
read('1.5', Integer.class, true);
for (String input : new List<String>{ '[1.5]', '[1,1.7]', '[-1.5]', '[1.0]', '[1e3]' }) {
  read(input, List<Integer>.class, false);
  read(input, List<Long>.class, false);
}
read('{"a":1.5}', Row.class, false);
read('{"b":"x","a":1.5}', Row.class, false);
read('{"x":1.5}', Map<String, Integer>.class, false);
