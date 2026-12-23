// JSON.serialize of a queried record that has a child subquery: the children as a query result, with and without rows.
Sb_Parent__c p = new Sb_Parent__c(Name = 'Jsc Parent');
Sb_Parent__c q = new Sb_Parent__c(Name = 'Jsc Empty');
insert new List<Sb_Parent__c>{ p, q };
insert new List<Sb_Child__c>{ new Sb_Child__c(Parent__c = p.Id), new Sb_Child__c(Parent__c = p.Id) };
List<Sb_Parent__c> rows = [SELECT Name, (SELECT Parent__c FROM Children__r) FROM Sb_Parent__c WHERE Name LIKE 'Jsc%' ORDER BY Name];
String mask = 'a0[0-9A-Za-z]{16}';
System.debug('with children ' + JSON.serialize(rows[1]).replaceAll(mask, 'ID'));
System.debug('no children ' + JSON.serialize(rows[0]).replaceAll(mask, 'ID'));
System.debug('pretty ' + JSON.serializePretty(rows[1]).replaceAll(mask, 'ID'));
System.debug('suppress nulls ' + JSON.serialize(rows[1], true).replaceAll(mask, 'ID'));
System.debug('child count ' + rows[1].Children__r.size());
