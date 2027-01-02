// Map.putAll(List) and new Map(List) with the rows of an aggregate query: without an Id column, and with one named Id that holds a text or an Id.
insert new List<Account>{ new Account(Name = 'Sb_Agg1', Site = 'Sb_Agg'), new Account(Name = 'Sb_Agg2', Site = 'Sb_Agg') };
String shown(Map<String, SObject> m) {
  List<String> out = new List<String>();
  for (String k : m.keySet()) out.add((k == null ? 'null' : k.startsWith('001') ? 'an Id of ' + k.length() : k) + '=' + (m.get(k) == null ? 'null' : 'a row'));
  return m.size() + ' ' + out + ' containsKey(null) ' + m.containsKey(null);
}
for (String q : new List<String>{
  'SELECT Name, COUNT(Id) c FROM Account WHERE Site = \'Sb_Agg\' GROUP BY Name ORDER BY Name',
  'SELECT Name Id, COUNT(Id) c FROM Account WHERE Site = \'Sb_Agg\' GROUP BY Name ORDER BY Name',
  'SELECT MAX(Id) Id FROM Account WHERE Site = \'Sb_Agg\'',
  'SELECT Id, COUNT(Name) c FROM Account WHERE Site = \'Sb_Agg\' GROUP BY Id',
  'SELECT COUNT(Name) c FROM Account WHERE Site = \'Sb_None\''
}) {
  String label = q.substringBefore(' FROM') + ' ';
  List<SObject> rows;
  try { rows = Database.query(q); System.debug(label + 'rows ' + rows.size()); } catch (Exception e) { System.debug(label + '!' + e.getTypeName() + ': ' + e.getMessage()); continue; }
  try { Map<String, SObject> m = new Map<String, SObject>(); m.putAll(rows); System.debug(label + 'String ' + shown(m)); } catch (Exception e) { System.debug(label + 'String !' + e.getTypeName() + ': ' + e.getMessage()); }
  try {
    Map<Id, SObject> m = new Map<Id, SObject>();
    m.putAll(rows);
    System.debug(label + 'Id ' + m.size() + ' containsKey(null) ' + m.containsKey(null));
  } catch (Exception e) { System.debug(label + 'Id !' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug(label + 'new String ' + shown(new Map<String, SObject>(rows))); } catch (Exception e) { System.debug(label + 'new String !' + e.getTypeName() + ': ' + e.getMessage()); }
}
try {
  Map<String, AggregateResult> m = new Map<String, AggregateResult>();
  m.putAll([SELECT Name, COUNT(Id) c FROM Account WHERE Site = 'Sb_Agg' GROUP BY Name]);
  System.debug('typed ' + m.size() + ' ' + m.containsKey(null));
} catch (Exception e) { System.debug('typed !' + e.getTypeName() + ': ' + e.getMessage()); }
