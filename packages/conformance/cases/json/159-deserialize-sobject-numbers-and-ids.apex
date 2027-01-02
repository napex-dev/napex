// JSON.deserialize into SObjects of a number past the limits of an Integer field, and of text of a wrong length, form or object into Id and reference fields.
void read(String input, Type t, String field) {
  String out = input + ' ' + t.getName() + ' ';
  try {
    Object o = JSON.deserialize(input, t);
    SObject r = o instanceof List<SObject> ? ((List<SObject>) o)[0] : o instanceof Map<String, Account> ? ((Map<String, Account>) o).get('k') : (SObject) o;
    Object held = r.get(field);
    out += held == null ? 'null' : '[' + held + '] ' + String.valueOf(held).length();
  } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
  System.debug(out);
}
for (String n : new List<String>{ '2147483647', '2147483648', '-2147483648', '-2147483649', '9223372036854775807', '9223372036854775808', '2147483647.9', '2147483648.0', '-2147483649.5', '1e10', '1e3', '1.7' }) {
  read('{"NumberOfEmployees":' + n + '}', Account.class, 'NumberOfEmployees');
  read('{"NumberOfEmployees":"' + n + '"}', Account.class, 'NumberOfEmployees');
}
read('[{"NumberOfEmployees":2147483648}]', List<Account>.class, 'NumberOfEmployees');
read('{"k":{"NumberOfEmployees":2147483648}}', Map<String, Account>.class, 'NumberOfEmployees');
read('{"attributes":{"type":"Account"},"NumberOfEmployees":2147483648}', SObject.class, 'NumberOfEmployees');
read('{"Name":"x","NumberOfEmployees":2147483648}', Account.class, 'NumberOfEmployees');
for (String text : new List<String>{ '001000000000001', '001000000000001AAA', '001000000000001AAB', '001000000000001aaa', '00100000000000', '0010000000000011', '0010000000000001AAA', '001-00000000001', 'abc', 'abcdefghijklmno', 'zzz000000000001', '000000000000000', '', '003000000000001AAA' }) {
  read('{"Id":"' + text + '"}', Account.class, 'Id');
  read('{"AccountId":"' + text + '"}', Contact.class, 'AccountId');
  read('{"OwnerId":"' + text + '"}', Account.class, 'OwnerId');
}
for (String text : new List<String>{ '5', '1.5', 'true', '{}', '[]', 'null' }) {
  read('{"Id":' + text + '}', Account.class, 'Id');
}
read('{"WhoId":"001000000000001AAA"}', Task.class, 'WhoId');
read('{"WhatId":"003000000000001AAA"}', Task.class, 'WhatId');
read('{"Id":"001000000000001AAA"}', Contact.class, 'Id');
read('[{"Id":"bad"}]', List<Account>.class, 'Id');
read('{"k":{"Id":"bad"}}', Map<String, Account>.class, 'Id');
read('{"attributes":{"type":"Account"},"Id":"bad"}', SObject.class, 'Id');
read('{"Name":"x","AccountId":"bad"}', Contact.class, 'AccountId');
