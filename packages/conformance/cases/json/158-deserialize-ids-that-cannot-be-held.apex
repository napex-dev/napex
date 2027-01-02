// JSON.deserialize of text of a wrong length or form into an Id, alone and inside a class, list, set and map.
public class Row {
  public Id i;
}
String shown(Object o) {
  if (o instanceof Row) {
    Id i = ((Row) o).i;
    return i == null ? 'Row null' : 'Row [' + i + '] ' + String.valueOf(i).length();
  }
  return String.valueOf(o);
}
void read(String input, Type t) {
  String out = input + ' ' + t.getName() + ' ';
  try {
    out += shown(JSON.deserialize(input, t));
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
List<String> texts = new List<String>{
  '001000000000001', '001000000000001AAA', '001000000000001AAB', '001000000000001aaa', '001000000000001ZZZ', '001000000000001!!!', '001A0000000001aIAA', '001a0000000001aIAA',
  '0', '00100000000000', '0010000000000011', '00100000000000111', '0010000000000001AAA', '001-00000000001', '001 00000000001', ' 001000000000001', '001000000000001 ',
  'abc', 'nope', 'abcdefghijklmno', 'Abc000000000001', 'zzz000000000001', 'a00000000000001', '999000000000001', '000000000000000', '000000000000000AAA', '', ' ', 'null'
};
for (String text : texts) {
  String quoted = '"' + text + '"';
  read(quoted, Id.class);
  read('{"i":' + quoted + '}', Row.class);
  read('[' + quoted + ']', List<Id>.class);
  read('{"k":' + quoted + '}', Map<String, Id>.class);
  read('{' + quoted + ':"v"}', Map<Id, String>.class);
}
for (String text : new List<String>{ '5', '1.5', '100000000000001', 'true', '{}', '[]', 'null' }) {
  read(text, Id.class);
  read('{"i":' + text + '}', Row.class);
  read('[' + text + ']', List<Id>.class);
  read('{"k":' + text + '}', Map<String, Id>.class);
}
read('["bad"]', Set<Id>.class);
read('["001000000000001","001000000000001AAA"]', Set<Id>.class);
read('{"001000000000001":1,"001000000000001AAA":2}', Map<Id, Integer>.class);
read('["001000000000001",   "bad"]', List<Id>.class);
read('{"i" : "bad"}', Row.class);
read('[{"i":"001000000000001"},{"i":"bad"}]', List<Row>.class);
read('{"001000000000001":"v","bad":"v"}', Map<Id, String>.class);
read('{"k":{"bad":1}}', Map<String, Map<Id, Integer>>.class);
read('[\n"001000000000001",\n  "bad"\n]', List<Id>.class);
read('  "bad"', Id.class);
try { System.debug('strict ' + shown(JSON.deserializeStrict('{"i":"bad"}', Row.class))); }
catch (Exception e) { System.debug('strict !' + e.getTypeName() + ': ' + e.getMessage()); }
try {
  JSONParser p = JSON.createParser('{"i":"bad"}');
  p.nextToken();
  System.debug('parser ' + shown(p.readValueAs(Row.class)));
} catch (Exception e) { System.debug('parser !' + e.getTypeName() + ': ' + e.getMessage()); }
