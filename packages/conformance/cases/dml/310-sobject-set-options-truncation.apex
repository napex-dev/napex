// SObject.setOptions with allowFieldTruncation: whether the DML that saves the record cuts a text that is too long.
Database.DmlOptions truncating = new Database.DmlOptions();
truncating.allowFieldTruncation = true;
String longName = 'x'.repeat(300);
List<String> out = new List<String>();

Account a = new Account(Name = longName);
a.setOptions(truncating);
try {
    insert a;
    out.add('insert statement ok, length ' + [SELECT Name FROM Account WHERE Id = :a.Id].Name.length());
} catch (Exception e) { out.add('insert statement: ' + e.getTypeName() + ': ' + e.getMessage().left(60)); }

Account b = new Account(Name = longName);
b.setOptions(truncating);
try {
    Database.SaveResult r = Database.insert(b);
    out.add('Database.insert ' + r.isSuccess() + ' ' + (r.isSuccess() ? '' : '' + r.getErrors()[0].getStatusCode()));
} catch (Exception e) { out.add('Database.insert: ' + e.getTypeName() + ': ' + e.getMessage().left(60)); }

Account c = new Account(Name = longName);
c.setOptions(truncating);
try {
    Database.SaveResult r = Database.insert(c, false);
    out.add('Database.insert allOrNone false ' + r.isSuccess() + ' ' + (r.isSuccess() ? '' : '' + r.getErrors()[0].getStatusCode()));
} catch (Exception e) { out.add('Database.insert allOrNone false: ' + e.getTypeName() + ': ' + e.getMessage().left(60)); }

Account d = new Account(Name = longName);
d.setOptions(truncating);
try {
    List<Database.SaveResult> rs = Database.insert(new List<Account>{ d }, true);
    out.add('Database.insert list allOrNone true ' + rs[0].isSuccess());
} catch (Exception e) { out.add('Database.insert list allOrNone true: ' + e.getTypeName() + ': ' + e.getMessage().left(60)); }

Sb_Parent__c p = new Sb_Parent__c(Name = 'x'.repeat(100), Ext__c = 'trunc-1');
p.setOptions(truncating);
try {
    Database.UpsertResult r = Database.upsert(p, Sb_Parent__c.Ext__c, true);
    out.add('upsert by key ' + r.isSuccess() + ' ' + r.isCreated() + ' length ' + [SELECT Name FROM Sb_Parent__c WHERE Ext__c = 'trunc-1'].Name.length());
} catch (Exception e) { out.add('upsert by key: ' + e.getTypeName() + ': ' + e.getMessage().left(80)); }

Sb_Parent__c q = new Sb_Parent__c(Name = 'y'.repeat(100), Ext__c = 'trunc-1');
q.setOptions(truncating);
try {
    List<Database.UpsertResult> rs = Database.upsert(new List<Sb_Parent__c>{ q }, Sb_Parent__c.Ext__c, true);
    out.add('upsert list update ' + rs[0].isSuccess() + ' ' + rs[0].isCreated() + ' length ' + [SELECT Name FROM Sb_Parent__c WHERE Ext__c = 'trunc-1'].Name.length());
} catch (Exception e) { out.add('upsert list update: ' + e.getTypeName() + ': ' + e.getMessage().left(80)); }

Account u = new Account(Name = 'short');
insert u;
u.Name = longName;
u.setOptions(truncating);
try {
    update u;
    out.add('update statement ok, length ' + [SELECT Name FROM Account WHERE Id = :u.Id].Name.length());
} catch (Exception e) { out.add('update statement: ' + e.getTypeName() + ': ' + e.getMessage().left(60)); }

Account none = new Account(Name = longName);
try {
    insert none;
    out.add('without options ok');
} catch (Exception e) { out.add('without options: ' + e.getTypeName() + ': ' + e.getMessage().left(60)); }
for (String s : out) System.debug(s);
