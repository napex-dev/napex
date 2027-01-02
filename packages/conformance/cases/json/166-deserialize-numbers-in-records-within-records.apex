// Numbers and text that an Integer field cannot hold, two and three records deep: parents, children and polymorphic parents, read as a record and as an SObject. Text in a polymorphic parent is in json/169.
String record(String type, String field, String within) {
  String head = '{"attributes":{"type":"' + type + '"},"' + field + '":';
  return head + (field == 'ChildAccounts' || field == 'Tasks' ? '{"totalSize":1,"done":true,"records":[' + within + ']}' : within) + '}';
}
for (String path : new List<String>{
  'Parent', 'ChildAccounts', 'What',
  'Parent.Parent', 'Parent.ChildAccounts', 'ChildAccounts.Parent', 'ChildAccounts.ChildAccounts', 'What.Parent', 'What.ChildAccounts', 'Tasks.What',
  'Parent.Parent.Parent', 'Parent.Parent.ChildAccounts', 'Parent.ChildAccounts.Parent', 'ChildAccounts.Parent.Parent', 'ChildAccounts.Parent.ChildAccounts', 'ChildAccounts.ChildAccounts.ChildAccounts', 'Parent.Tasks.What',
  'What.Parent.Parent', 'What.Parent.ChildAccounts', 'What.ChildAccounts.Parent', 'What.ChildAccounts.ChildAccounts', 'What.Tasks.What', 'Tasks.What.Parent', 'Tasks.What.ChildAccounts'
}) {
  List<String> steps = path.split('\\.');
  Boolean polymorphic = path.contains('What');
  for (String n : new List<String>{ '2147483648', '1e10', '"abc"', '"2147483648"', '"5"', '"+5"', '" 5"', '" "' }) {
    if (polymorphic && n.startsWith('"') && n != '"5"') continue;
    String input = '{"attributes":{"type":"Account"},"NumberOfEmployees":' + n + '}';
    for (Integer i = steps.size() - 1; i >= 0; i--) input = record(steps[i] == 'What' ? 'Task' : 'Account', steps[i], input);
    for (Type t : new List<Type>{ steps[0] == 'What' ? Task.class : Account.class, SObject.class }) {
      String out = (t == SObject.class ? 'SObject ' : '') + path + ' ' + n + ' ';
      try {
        SObject held = (SObject) JSON.deserialize(input, t);
        for (String step : steps) held = step == 'ChildAccounts' || step == 'Tasks' ? held.getSObjects(step)[0] : held.getSObject(step);
        out += '[' + held.get('NumberOfEmployees') + ']';
      } catch (Exception e) { out += '!' + e.getTypeName() + ': ' + e.getMessage(); }
      System.debug(out);
    }
  }
}
