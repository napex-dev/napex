Account a = new Account(Name = 'x', NumberOfEmployees = 3);
a.Description = null;
Map<String, Object> m = a.getPopulatedFieldsAsMap();
System.debug(m);
for (String k : m.keySet()) {
  System.debug(k);
}
Contact c = new Contact(LastName = 'L');
c.Account = a;
System.debug(c.getPopulatedFieldsAsMap());
Map<String, Object> copy = m.clone();
copy.put('Extra', 1);
System.debug(m.size() + ' ' + copy.size());
System.debug(new Account().getPopulatedFieldsAsMap());
