// An auto number a failed transaction drew, seen from the next one.
Sb_Parent__c parent = new Sb_Parent__c(Name = 'Sb_Number');
insert parent;
insert new Sb_Child__c(Parent__c = parent.Id);
// next transaction
insert new Sb_Child__c(Parent__c = [SELECT Id FROM Sb_Parent__c WHERE Name = 'Sb_Number'].Id);
Integer zero = 1 / 0;
// next transaction
Sb_Parent__c parent = [SELECT Id FROM Sb_Parent__c WHERE Name = 'Sb_Number'];
insert new Sb_Child__c(Parent__c = parent.Id);
List<Sb_Child__c> children = [SELECT Name FROM Sb_Child__c WHERE Parent__c = :parent.Id ORDER BY Name];
System.debug(children.size());
System.debug(Integer.valueOf(children[1].Name.substringAfter('-')) - Integer.valueOf(children[0].Name.substringAfter('-')));
delete parent;
