// Delete of one child, of every child, and of the parent (the parent is gone, no row to read).
Sb_Parent__c p = new Sb_Parent__c(Name = 'rollup123');
insert p;
Sb_Child__c a = new Sb_Child__c(Parent__c = p.Id, Amount__c = 7, When__c = Date.newInstance(2026, 2, 1), At__c = Datetime.newInstanceGmt(2026, 2, 1, 8, 0, 0), Kind__c = 'Open');
Sb_Child__c b = new Sb_Child__c(Parent__c = p.Id, Amount__c = 25, When__c = Date.newInstance(2026, 5, 1), At__c = Datetime.newInstanceGmt(2026, 5, 1, 8, 0, 0), Kind__c = 'Closed');
insert new List<Sb_Child__c>{ a, b };
List<String> fields = new List<String>{ 'Children__c', 'Total__c', 'MaxAmount__c', 'MinAmount__c', 'FirstWhen__c', 'LastAt__c', 'OpenCount__c', 'BigCount__c', 'OpenTotal__c' };
String soql = 'SELECT ' + String.join(fields, ', ') + ' FROM Sb_Parent__c WHERE Id = \'' + p.Id + '\'';
System.debug('start ' + Database.query(soql));
delete b;
System.debug('b deleted ' + Database.query(soql));
delete new List<Sb_Child__c>{ a };
System.debug('a deleted ' + Database.query(soql));
Sb_Parent__c wasThere = [SELECT Id FROM Sb_Parent__c WHERE Id = :p.Id];
delete p;
List<Sb_Parent__c> gone = [SELECT Id FROM Sb_Parent__c WHERE Id = :p.Id];
System.debug('parent deleted, rows ' + gone.size());
