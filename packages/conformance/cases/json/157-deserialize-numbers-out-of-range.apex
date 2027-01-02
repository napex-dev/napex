// JSON.deserialize of numbers at and past the limits of Integer and Long, and of a decimal into them, alone and inside a class, list, set and map.
public class Row {
  public Integer a;
  public Long l;
}
void read(String input, Type t) {
  String out = input + ' ' + t.getName() + ' ';
  try {
    out += String.valueOf(JSON.deserialize(input, t));
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
for (String n : new List<String>{ '2147483647', '2147483648', '-2147483648', '-2147483649', '9223372036854775807', '9223372036854775808', '-9223372036854775808', '-9223372036854775809', '99999999999999999999' }) {
  for (String text : new List<String>{ n, '"' + n + '"' }) {
    read(text, Integer.class);
    read(text, Long.class);
    read('[' + text + ']', List<Integer>.class);
    read('[' + text + ']', List<Long>.class);
    read('{"a":' + text + '}', Row.class);
    read('{"l":' + text + '}', Row.class);
    read('{"k":' + text + '}', Map<String, Integer>.class);
    read('{"k":' + text + '}', Map<String, Long>.class);
  }
}
for (String n : new List<String>{ '2147483647.9', '2147483648.0', '-2147483648.5', '-2147483649.0', '1e10', '9223372036854775807.5', '9223372036854775808.0', '1e19', '1e400', '"1.5"', '"1.0"', '"1e3"', '"+5"', '" 5"', '"007"', '""' }) {
  read(n, Integer.class);
  read(n, Long.class);
  read('[' + n + ']', List<Integer>.class);
  read('{"a":' + n + '}', Row.class);
  read('{"l":' + n + '}', Row.class);
  read('{"k":' + n + '}', Map<String, Integer>.class);
}
read('[2147483648]', Set<Integer>.class);
read('[9223372036854775808]', Set<Long>.class);
read('[1.5]', Set<Integer>.class);
read('{"k":1.5}', Map<String, Integer>.class);
read('{"j":1,"k":1.5}', Map<String, Long>.class);
read('[1,2147483648]', List<Integer>.class);
read('[1,    2147483648,3]', List<Integer>.class);
read('[ 2147483648 ]', List<Integer>.class);
read('{"l":1,"a":2147483648}', Row.class);
read('{"a" : 2147483648}', Row.class);
read('{"a":2147483648,"l":9223372036854775808}', Row.class);
read('[{"a":1},{"a":2147483648}]', List<Row>.class);
read('{"k":[2147483648]}', Map<String, List<Integer>>.class);
read('{"zz":99999999999999999999,"a":1}', Row.class);
read('[\n1,\n  2147483648\n]', List<Integer>.class);
read('\n 2147483648', Integer.class);
read('  2147483648', Integer.class);
read('{"2147483648":1}', Map<Integer, Integer>.class);
read('{"k":2147483648}', Map<String, Object>.class);
try { System.debug('strict ' + JSON.deserializeStrict('{"a":2147483648}', Row.class)); }
catch (Exception e) { System.debug('strict !' + e.getTypeName() + ': ' + e.getMessage()); }
for (String input : new List<String>{ '{"a":2147483648}', '[2147483648]', '2147483648' }) {
  try {
    JSONParser p = JSON.createParser(input);
    p.nextToken();
    Object o = p.readValueAs(input.startsWith('{') ? Row.class : input.startsWith('[') ? List<Integer>.class : Integer.class);
    System.debug('parser ' + input + ' ' + o);
  } catch (Exception e) { System.debug('parser ' + input + ' !' + e.getTypeName() + ': ' + e.getMessage()); }
}
