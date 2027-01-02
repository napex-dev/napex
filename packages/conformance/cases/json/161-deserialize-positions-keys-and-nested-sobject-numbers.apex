// Follow-ups of json/157-160: positions when a newline follows the bracket, bad Integer and Long keys, quoted text in an error, nested SObject numbers, and odd SObject Ids.
public class Row {
  public Integer a;
  public Id i;
}
String shown(Object o, String field) {
  if (field == null) return String.valueOf(o);
  SObject r = (SObject) o;
  Object held = r.get(field);
  return held == null ? 'null' : '[' + held + '] ' + String.valueOf(held).length();
}
void read(String label, String input, Type t) {
  String out = label + ' ' + t.getName() + ' ';
  try {
    out += String.valueOf(JSON.deserialize(input, t));
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
String esc(String s) { return s.replace('\n', '\\n').replace('\t', '\\t'); }
List<String> pretty = new List<String>{ '{\n  "a": 2147483648\n}', '{\n  "a": 1,\n  "i": "bad"\n}', '{\n  "i": "bad"\n}' };
for (String input : pretty) read(esc(input), input, Row.class);
read(esc('[\n  2147483648\n]'), '[\n  2147483648\n]', List<Integer>.class);
read(esc('{\n "bad": 1\n}'), '{\n "bad": 1\n}', Map<Id, Integer>.class);
for (String n : new List<String>{ '2147483648', '"abc"' }) {
  String input = '{\n "NumberOfEmployees": ' + n + '\n}';
  read(esc(input), input, Account.class);
}
for (String input : new List<String>{ '{"+5":1}', '{"":1}', '{"abc":1}', '{"1":1,"x":2}', '{"x":1,"y":2}', '{"-":1}', '{ "abc" : 1 }', '{\n "abc": 1\n}' }) {
  read(esc(input), input, Map<Integer, Integer>.class);
  read(esc(input), input, Map<Long, Integer>.class);
}
read('nested', '{"k":{"abc":1}}', Map<String, Map<Integer, Integer>>.class);
read('nested long', '{"k":{"abc":1}}', Map<String, Map<Long, Integer>>.class);
read('nested int', '{"1":{"abc":1}}', Map<Integer, Map<Integer, Integer>>.class);
for (String input : new List<String>{ '["a\\"b"]', '["a\\\\b"]', '["a\\tb"]', '["a\\/b"]', '["a\\u0041"]' }) {
  read(input, input, List<Integer>.class);
  read(input, input, List<Id>.class);
}
for (String input : new List<String>{ '"\\t5"', '"+"', '"a\\"b"' }) {
  read(input, input, Integer.class);
  read(input, input, Long.class);
  read(input, input, Id.class);
}
for (String n : new List<String>{ '2147483648', '1e10', '"abc"', '"2147483648"' }) {
  String acc = '{"NumberOfEmployees":' + n + '}';
  String typed = '{"attributes":{"type":"Account"},"NumberOfEmployees":' + n + '}';
  Map<String, String> inputs = new Map<String, String>{
    'Contact.Account' => '{"Account":' + acc + '}',
    'Contact.Account.Parent' => '{"Account":{"Parent":' + acc + '}}',
    'Contact.Account.Parent typed' => '{"Account":{"attributes":{"type":"Account"},"Parent":' + typed + '}}',
    'Account.ChildAccounts' => '{"ChildAccounts":{"totalSize":1,"done":true,"records":[' + acc + ']}}',
    'Task.What' => '{"What":' + typed + '}',
    'SObject Contact.Account' => '{"attributes":{"type":"Contact"},"Account":' + typed + '}',
    'SObject Account.ChildAccounts' => '{"attributes":{"type":"Account"},"ChildAccounts":{"totalSize":1,"done":true,"records":[' + typed + ']}}'
  };
  for (String shape : inputs.keySet()) {
    String out = shape + ' ' + n + ' ';
    try {
      Type t = shape.startsWith('SObject') ? SObject.class : shape.startsWith('Contact') ? Contact.class : shape.startsWith('Task') ? Task.class : Account.class;
      SObject s = (SObject) JSON.deserialize(inputs.get(shape), t);
      SObject held = shape.contains('ChildAccounts') ? s.getSObjects('ChildAccounts')[0]
        : shape.startsWith('Task') ? s.getSObject('What')
        : shape.contains('Parent') ? s.getSObject('Account').getSObject('Parent')
        : s.getSObject('Account');
      out += shown(held, 'NumberOfEmployees');
    } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
    System.debug(out);
  }
}
List<String> ids = new List<String>{ '"Abc000000000001"', '"001 00000000001"', '"001AAA000000001"', '"001A0AA00000001"', '"001A0A000000001"', '"001AAAAA0000001"', '5', 'true', '100000000000001' };
for (String text : ids) {
  for (String field : new List<String>{ 'Id', 'AccountId' }) {
    String out = field + ' ' + text + ' ';
    try {
      out += shown(JSON.deserialize('{"' + field + '":' + text + '}', field == 'Id' ? Account.class : Contact.class), field);
    } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
    System.debug(out);
  }
  read('Id.class ' + text, text, Id.class);
}
