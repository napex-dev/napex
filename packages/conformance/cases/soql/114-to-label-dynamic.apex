List<String> out = new List<String>();
insert new Account(Name = 'A', Type = 'Customer - Direct');
for (String q : new List<String>{
  'SELECT Name, toLabel(Type) FROM Account',
  'SELECT Name FROM Account WHERE toLabel(Type) = \'Customer - Direct\'',
  'SELECT Name FROM Account WHERE toLabel(Type) IN (\'Customer - Direct\')',
  'SELECT Name FROM Account ORDER BY toLabel(Type)',
  'SELECT Name FROM Account WHERE Type = \'Customer - Direct\' ORDER BY Name',
  'SELECT Name, toLabel(Name) FROM Account'
}) {
  try { List<Account> r = Database.query(q); out.add(q + ' -> ' + r.size()); } catch (Exception e) { out.add(q + ' -> ' + e.getTypeName() + ' ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
