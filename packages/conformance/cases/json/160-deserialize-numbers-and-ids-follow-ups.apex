// Follow-ups of json/157-159: where the error points, other text at the root, decimals into Long, numbers through SObject, and the Id held at the root and in a map.
public class Row {
  public Integer a;
  public Account acc;
}
void read(String input, Type t) {
  String out = input + ' ' + t.getName() + ' ';
  try {
    out += String.valueOf(JSON.deserialize(input, t));
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
for (String input : new List<String>{ '2147483648 ', '2147483648     ', ' 2147483648 ', '2147483648;x', '"2147483648" ' , '  "2147483648"', '"abc"', '"5.0"', '"5 "', '" "', '"-"', '"1_0"' }) {
  read(input, Integer.class);
  read(input, Long.class);
}
for (String input : new List<String>{ '["abc"]', '["-"]', '["1_0"]' }) {
  read(input, List<Integer>.class);
  read(input, List<Long>.class);
}
for (String input : new List<String>{ '"abc" ', '  "abc"  ', '5 ', '"001-00000000001AAA"', '"abcdefghijklmnoAAA"', '"abcdefghijklmnopqr"', '"Abc000000000001EAA"', '"001-00000000001!!!"', '"                  "', '"001000000000001AAA "' }) {
  read(input, Id.class);
}
for (String n : new List<String>{ '9007199254740993.0', '1234567890123456789.0', '9223372036854777856.0', '-9223372036854775809.0', '-9223372036854777856.0', '9007199254740993e0', '-2147483648.0', '2147483647.0', '-0.5' }) {
  read(n, Integer.class);
  read(n, Long.class);
}
for (String n : new List<String>{ '"2147483648"', '-2147483649', '9223372036854775807', '9223372036854775808', '99999999999999999999', '2147483648.0', '2147483647.9', '1e10', '"1.5"', '"abc"', '4294967296' }) {
  String body = '{"attributes":{"type":"Account"},"NumberOfEmployees":' + n + '}';
  try {
    SObject s = (SObject) JSON.deserialize(body, SObject.class);
    System.debug('SObject ' + n + ' ' + s.get('NumberOfEmployees'));
  } catch (Exception e) { System.debug('SObject ' + n + ' !' + e.getTypeName() + ': ' + e.getMessage()); }
}
read('[{"attributes":{"type":"Account"},"NumberOfEmployees":2147483648}]', List<SObject>.class);
read('[{"NumberOfEmployees":2147483648}]', List<SObject>.class);
read('{"acc":{"NumberOfEmployees":2147483648}}', Row.class);
read('{"Account":{"NumberOfEmployees":2147483648}}', Contact.class);
read('{"Account":{"attributes":{"type":"Account"},"NumberOfEmployees":2147483648}}', Contact.class);
for (String text : new List<String>{ '001000000000001AAA', '001000000000001', '001A0000000001aIAA', '000000000000000AAA', '' }) {
  Id root = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Object o = JSON.deserialize('"' + text + '"', Id.class);
  Map<String, Id> m = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  List<Id> l = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Id fromMap = m.get('k');
  System.debug(text + ' root ' + String.valueOf(root).length() + ' object ' + String.valueOf(o).length() + ' map ' + String.valueOf(m.get('k')).length() + ' assigned ' + String.valueOf(fromMap).length() + ' list ' + String.valueOf(l[0]).length() + ' equal ' + (root == l[0]) + ' ' + (o == (Object) l[0]) + ' json ' + JSON.serialize(root));
}
