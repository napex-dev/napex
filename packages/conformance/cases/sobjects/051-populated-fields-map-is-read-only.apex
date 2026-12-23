Account a = new Account(Name = 'x');
Map<String, Object> m = a.getPopulatedFieldsAsMap();
m.put('Name', 'changed');
