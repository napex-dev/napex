// A unique field's value after its record is deleted and undeleted, and on upsert.
List<String> out = new List<String>();
Sb_Parent__c first = new Sb_Parent__c(Name = 'U1', Ext__c = 'Dup-1');
insert first;
delete first;
Sb_Parent__c second = new Sb_Parent__c(Name = 'U2', Ext__c = 'Dup-1');
Database.SaveResult r = Database.insert(second, false);
out.add('1 value of a deleted record is free ' + r.isSuccess() + ' ' + (r.isSuccess() ? '' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage().replace(first.Id, '<first>')));
Database.UndeleteResult back = Database.undelete(first, false);
out.add('2 undelete into a taken value ' + back.isSuccess() + ' ' + (back.isSuccess() ? '' : back.getErrors()[0].getStatusCode() + ' | ' + back.getErrors()[0].getMessage().replace(second.Id, '<second>').replace(first.Id, '<first>') + ' | ' + back.getErrors()[0].getFields()));
try { undelete first; out.add('3 ok'); }
catch (DmlException e) { out.add('3 ' + e.getDmlType(0) + ' | ' + e.getMessage().replace(second.Id, '<second>').replace(first.Id, '<first>')); }
out.add('3 rows with the value ' + [SELECT COUNT() FROM Sb_Parent__c WHERE Ext__c = 'Dup-1']);
delete second;
out.add('4 undelete once the value is free ' + Database.undelete(first, false).isSuccess());

Sb_Parent__c held = new Sb_Parent__c(Name = 'H', Ext__c = 'Up-1');
insert held;
List<Database.UpsertResult> rs = Database.upsert(new List<Sb_Parent__c>{
    new Sb_Parent__c(Name = 'new taken', Ext__c = 'up-1'),
    new Sb_Parent__c(Id = held.Id, Ext__c = 'Up-1'),
    new Sb_Parent__c(Name = 'new free', Ext__c = 'Up-2'),
    new Sb_Parent__c(Id = first.Id, Ext__c = 'UP-2')
}, false);
for (Database.UpsertResult u : rs) out.add('5 upsert ' + u.isSuccess() + ' created ' + u.isCreated() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getStatusCode() + ' ' + u.getErrors()[0].getMessage().replaceAll('a[0-9A-Za-z]{17}', '<id>')));

Sb_Parent__c x = new Sb_Parent__c(Name = 'X', Ext__c = 'S-1');
Sb_Parent__c y = new Sb_Parent__c(Name = 'Y', Ext__c = 'S-2');
insert new List<Sb_Parent__c>{ x, y };
x.Ext__c = 'S-2';
y.Ext__c = 'S-1';
for (Database.SaveResult s : Database.update(new List<Sb_Parent__c>{ x, y }, false)) out.add('6 swap in one call ' + s.isSuccess() + ' ' + (s.isSuccess() ? '' : String.valueOf(s.getErrors()[0].getStatusCode())));
x.Ext__c = null;
update x;
y.Ext__c = null;
out.add('7 to blank beside a blank ' + Database.update(y, false).isSuccess());
for (String s : out) System.debug(s);
