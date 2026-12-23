List<String> out = new List<String>();
insert new List<Account>{ new Account(Name = 'A', Type = 'Customer - Direct'), new Account(Name = 'B', Type = 'Prospect'), new Account(Name = 'C') };
for (Account a : [SELECT Name, Type, toLabel(Type) lbl FROM Account ORDER BY Name]) out.add('select ' + a.Name + ' ' + a.Type + ' ' + a.get('lbl'));
for (Account a : [SELECT Name, toLabel(Type) FROM Account ORDER BY Name]) out.add('no alias ' + a.Name + ' ' + a.Type);
for (Account a : [SELECT Name FROM Account WHERE toLabel(Type) = 'Customer - Direct']) out.add('where label ' + a.Name);
for (Account a : [SELECT Name FROM Account WHERE Type = 'Customer - Direct']) out.add('where value ' + a.Name);
for (Account a : [SELECT Name FROM Account WHERE toLabel(Type) IN ('Prospect', 'Nope') ORDER BY Name]) out.add('where in ' + a.Name);
for (Account a : [SELECT Name FROM Account ORDER BY toLabel(Type), Name]) out.add('order ' + a.Name);
try { for (Account a : Database.query('SELECT Name, toLabel(Type) FROM Account ORDER BY Name')) out.add('dynamic ' + a.Name + ' ' + a.Type); } catch (Exception e) { out.add('dynamic ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.query('SELECT toLabel(Name) FROM Account'); out.add('non picklist ok'); } catch (Exception e) { out.add('non picklist ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
