// Field history outside a test (Sb_Hist__c): what the writing transaction sees, and what later ones read after updates, a delete and an undelete.
Sb_Hist__c r = new Sb_Hist__c(Name = 'sbs88', Code__c = 'a', Amount__c = 1);
insert r;
System.debug('in the insert ' + [SELECT COUNT() FROM Sb_Hist__History WHERE ParentId = :r.Id]);
// next transaction
Sb_Hist__c r = [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88'];
for (Sb_Hist__History h : [SELECT Field, DataType, OldValue, NewValue FROM Sb_Hist__History WHERE ParentId = :r.Id]) {
    System.debug('after insert: ' + h.Field + ' ' + h.DataType + ' ' + h.OldValue + ' ' + h.NewValue);
}
r.Code__c = 'b';
update r;
r.Code__c = 'c';
r.Amount__c = 2.5;
update r;
System.debug('in the updates ' + [SELECT COUNT() FROM Sb_Hist__History WHERE ParentId = :r.Id]);
// next transaction
Sb_Hist__c r = [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88'];
List<String> out = new List<String>();
for (Sb_Hist__History h : [SELECT Field, DataType, OldValue, NewValue FROM Sb_Hist__History WHERE ParentId = :r.Id]) {
    out.add('after updates: ' + h.Field + ' ' + h.DataType + ' ' + h.OldValue + ' ' + h.NewValue);
}
out.sort();
for (String line : out) {
    System.debug(line);
}
delete r;
// next transaction
Sb_Hist__c r = [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88' ORDER BY CreatedDate DESC LIMIT 1 ALL ROWS];
System.debug('after delete ' + [SELECT COUNT() FROM Sb_Hist__History WHERE ParentId = :r.Id]);
System.debug('after delete, all rows ' + [SELECT COUNT() FROM Sb_Hist__History WHERE ParentId = :r.Id ALL ROWS]);
undelete r;
// next transaction
Sb_Hist__c r = [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88'];
List<String> out = new List<String>();
for (Sb_Hist__History h : [SELECT Field, IsDeleted FROM Sb_Hist__History WHERE ParentId = :r.Id]) {
    out.add('after undelete: ' + h.Field + ' ' + h.IsDeleted);
}
out.sort();
for (String line : out) {
    System.debug(line);
}
