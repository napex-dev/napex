// A field may be written with the name of the object in front: Account.Name on Account, in SELECT, WHERE, ORDER BY and GROUP BY, also through a parent.
List<String> out = new List<String>();
insert new List<Account>{ new Account(Name = 'qual1'), new Account(Name = 'qual2') };
List<Account> a = [SELECT Account.Name, Account.Id FROM Account WHERE Account.Name = 'qual1'];
out.add('select ' + a.size() + ' ' + a[0].Name);
out.add('order ' + [SELECT Name FROM Account WHERE Account.Name LIKE 'qual%' ORDER BY Account.Name DESC][0].Name);
List<AggregateResult> g = [SELECT COUNT(Name) n FROM Account WHERE Name LIKE 'qual%' GROUP BY Account.CreatedBy.Id];
out.add('group by ' + g.size() + ' ' + g[0].get('n'));
Contact c = new Contact(LastName = 'qualc', AccountId = a[0].Id);
insert c;
out.add('through parent ' + [SELECT Contact.Account.Name FROM Contact WHERE Contact.LastName = 'qualc'][0].Account.Name);
try { Database.query('SELECT Contact.Name FROM Account'); out.add('wrong object ok'); } catch (Exception e) { out.add('wrong object ' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ')); }
try { Database.query('SELECT Account.Nope FROM Account'); out.add('no such field ok'); } catch (Exception e) { out.add('no such field ' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ')); }
for (String s : out) System.debug(s);
