// A getter called straight on the record's address field, and the static getDistance of an address without coordinates.
Savepoint sbSp = Database.setSavepoint();
List<String> out = new List<String>();
Account acc = new Account(Name = 'Members off record', BillingCity = 'Aarhus');
insert acc;
acc = [SELECT BillingAddress FROM Account WHERE Id = :acc.Id];
out.add('getter ' + acc.BillingAddress.getCity());
out.add('static no point ' + Location.getDistance(acc.BillingAddress, Location.newInstance(1, 2), 'mi'));
for (String s : out) System.debug(s);
Database.rollback(sbSp);
