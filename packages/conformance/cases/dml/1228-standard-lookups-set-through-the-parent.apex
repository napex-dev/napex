// Lookups of standard objects set through a parent record: fields an upsert can match on, a name, an owner, a record type and a lookup of several objects.
Map<Id, String> names = new Map<Id, String>();
String clean(String s) {
    return s == null ? 'null' : s.replaceAll('[a-zA-Z0-9]{15}([A-Z0-5]{3})?(?![a-zA-Z0-9])', '<id>');
}
String named(Object id) {
    return id == null ? 'null' : names.containsKey((Id) id) ? names.get((Id) id) : 'another';
}
void show(String label, SObject row, String field, Database.Error[] errors) {
    String out = label + ': ';
    if (errors.isEmpty()) out += 'saved'; else for (Database.Error e : errors) out += e.getStatusCode() + ' ' + clean(e.getMessage()) + ' ' + e.getFields() + ' ';
    System.debug(out + ' | id ' + (row.Id != null) + ' field ' + named(row.get(field)) + ' parent ' + (row.getSObject(field.replace('__c', '__r').replace('AccountId', 'Account')) != null));
    if (errors.isEmpty()) System.debug('  stored ' + named(Database.query('SELECT ' + field + ' FROM ' + row.getSObjectType() + ' WHERE Id = \'' + row.Id + '\'')[0].get(field)));
}
void ins(String label, SObject row, String field) {
    try { show('insert ' + label, row, field, Database.insert(row, false).getErrors()); } catch (Exception e) { System.debug('insert ' + label + ' threw ' + e.getTypeName() + ' ' + clean(e.getMessage())); }
}
void upd(String label, SObject row, String field) {
    try { show('update ' + label, row, field, Database.update(row, false).getErrors()); } catch (Exception e) { System.debug('update ' + label + ' threw ' + e.getTypeName() + ' ' + clean(e.getMessage())); }
}
Sb_Keyed__c a = new Sb_Keyed__c(Name = 'a', Ext__c = 'A', Code__c = 'twice', Num__c = 1.5, Solo__c = 'sa');
Sb_Keyed__c b = new Sb_Keyed__c(Name = 'b', Ext__c = 'B', Code__c = 'twice', Num__c = 2, Solo__c = 'sb');
Sb_Keyed__c c = new Sb_Keyed__c(Name = 'c', Ext__c = 'C', Code__c = 'once');
insert new List<Sb_Keyed__c>{ a, b, c };
names.put(a.Id, 'a');
names.put(b.Id, 'b');
names.put(c.Id, 'c');

Account acc = new Account(Name = 'Sb acc', AccountNumber = '77');
insert acc;
Contact con = new Contact(LastName = 'Sb con', Email = 'sbcon@example.com', AccountId = acc.Id);
insert con;
names.put(acc.Id, 'acc');
names.put(con.Id, 'con');
ins('account by name', new Contact(LastName = 'x1', Account = new Account(Name = 'Sb acc')), 'AccountId');
ins('account by number', new Contact(LastName = 'x2', Account = new Account(AccountNumber = '77')), 'AccountId');
ins('account by id', new Contact(LastName = 'x3', Account = new Account(Id = acc.Id)), 'AccountId');
ins('account id beside an account', new Contact(LastName = 'x4', AccountId = acc.Id, Account = new Account(Name = 'other')), 'AccountId');
void other(String label, SObject row, String field) {
    try {
        Database.SaveResult r = Database.insert(row, false);
        String out = label + ': ' + r.isSuccess();
        for (Database.Error e : r.getErrors()) out += ' ' + e.getStatusCode() + ' ' + clean(e.getMessage()) + ' ' + e.getFields();
        Object held = row.get(field);
        System.debug(out + ' ' + (held == null ? 'null' : held == UserInfo.getUserId() ? 'me' : named(held)));
    } catch (Exception e) { System.debug(label + ' threw ' + e.getTypeName() + ' ' + clean(e.getMessage())); }
}
other('owner by username', new Account(Name = 'o1', Owner = new User(Username = UserInfo.getUserName())), 'OwnerId');
other('owner by unknown username', new Account(Name = 'o2', Owner = new User(Username = 'nobody@nowhere.sb')), 'OwnerId');
Task about(String relationship, SObject parent) {
    Task t = new Task(Subject = 't');
    t.putSObject(relationship, parent);
    return t;
}
other('who by email', about('Who', new Contact(Email = 'sbcon@example.com')), 'WhoId');
other('who by email, none', about('Who', new Contact(Email = 'none@example.com')), 'WhoId');
other('what by name', about('What', new Account(Name = 'Sb acc')), 'WhatId');
other('what by external id', about('What', new Sb_Parent__c(Ext__c = 'none')), 'WhatId');
other('record type by name', new Sb_Parent__c(Name = 'r1', RecordType = new RecordType(Name = 'Sb Alpha')), 'RecordTypeId');
other('record type by developer name', new Sb_Parent__c(Name = 'r2', RecordType = new RecordType(DeveloperName = 'Sb_Alpha')), 'RecordTypeId');
other('fixed master', new Sb_Child__c(Parent__r = new Sb_Parent__c(Ext__c = 'none')), 'Parent__c');
Sb_Parent__c p = new Sb_Parent__c(Name = 'p', Ext__c = 'P');
insert p;
names.put(p.Id, 'p');
Sb_Child__c child = new Sb_Child__c(Parent__r = new Sb_Parent__c(Ext__c = 'P'));
other('fixed master there', child, 'Parent__c');
upd('fixed master, same', new Sb_Child__c(Id = child.Id, Parent__r = new Sb_Parent__c(Ext__c = 'P')), 'Parent__c');
upd('fixed master, none', new Sb_Child__c(Id = child.Id, Parent__r = new Sb_Parent__c(Ext__c = 'none')), 'Parent__c');
other('reports to by email', new Contact(LastName = 'x5', ReportsTo = new Contact(Email = 'SBCON@example.com')), 'ReportsToId');
other('reports to by email, none', new Contact(LastName = 'x6', ReportsTo = new Contact(Email = 'None@example.com')), 'ReportsToId');
other('reports to by email, and a malformed email', new Contact(LastName = 'x7', Email = 'a@b', ReportsTo = new Contact(Email = 'none@example.com')), 'ReportsToId');
other('reports to by name', new Contact(LastName = 'x8', ReportsTo = new Contact(LastName = 'Sb con')), 'ReportsToId');
other('only a nested parent', new Contact(LastName = 'x9', Account = new Account(Parent = new Account(Name = 'Sb acc'))), 'AccountId');
other('a field and a nested parent', new Contact(LastName = 'x10', ReportsTo = new Contact(Email = 'sbcon@example.com', Account = new Account(Name = 'Sb acc'))), 'ReportsToId');
other('id, field and a nested parent', new Contact(LastName = 'x11', ReportsTo = new Contact(Id = con.Id, Account = new Account(Name = 'Sb acc'))), 'ReportsToId');
