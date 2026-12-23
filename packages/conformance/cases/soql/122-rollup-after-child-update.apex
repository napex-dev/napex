// A child update moves the parent's roll-ups: amount, kind and date changes, a value set back to null.
Sb_Parent__c p = new Sb_Parent__c(Name = 'rollup122');
insert p;
Sb_Child__c a = new Sb_Child__c(Parent__c = p.Id, Amount__c = 5, When__c = Date.newInstance(2026, 2, 1), At__c = Datetime.newInstanceGmt(2026, 2, 1, 8, 0, 0), Kind__c = 'Open');
Sb_Child__c b = new Sb_Child__c(Parent__c = p.Id, Amount__c = 30, When__c = Date.newInstance(2026, 6, 1), At__c = Datetime.newInstanceGmt(2026, 6, 1, 8, 0, 0), Kind__c = 'Closed');
insert new List<Sb_Child__c>{ a, b };
List<String> fields = new List<String>{ 'Children__c', 'Total__c', 'MaxAmount__c', 'MinAmount__c', 'FirstWhen__c', 'LastAt__c', 'OpenCount__c', 'BigCount__c', 'OpenTotal__c' };
String soql = 'SELECT ' + String.join(fields, ', ') + ' FROM Sb_Parent__c WHERE Id = \'' + p.Id + '\'';
System.debug('start ' + Database.query(soql));
a.Amount__c = 50;
update a;
System.debug('a.Amount 50 ' + Database.query(soql));
b.Kind__c = 'Open';
update b;
System.debug('b.Kind Open ' + Database.query(soql));
b.Amount__c = null;
b.When__c = null;
b.At__c = null;
update b;
System.debug('b nulled ' + Database.query(soql));
a.Kind__c = 'Closed';
a.Amount__c = 10;
update a;
System.debug('a closed 10 ' + Database.query(soql));
// An update that changes nothing the roll-up reads.
Sb_Child__c bAgain = new Sb_Child__c(Id = b.Id, Kind__c = 'Open');
update bAgain;
System.debug('no-op ' + Database.query(soql));
delete p;
