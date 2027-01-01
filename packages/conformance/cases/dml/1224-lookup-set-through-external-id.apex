// A required lookup, an optional one and a master-detail field set through the external Id of the parent: insert, update and upsert, with a parent that exists and one that does not.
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

ins('required', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'A')), 'Need__c');
ins('required, no such parent', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none')), 'Need__c');
ins('optional', new Sb_Link__c(Need__c = a.Id, Maybe__r = new Sb_Keyed__c(Ext__c = 'B')), 'Maybe__c');
ins('optional, no such parent', new Sb_Link__c(Need__c = a.Id, Maybe__r = new Sb_Keyed__c(Ext__c = 'none')), 'Maybe__c');
ins('master', new Sb_LinkKid__c(Boss__r = new Sb_Keyed__c(Ext__c = 'A')), 'Boss__c');
ins('master, no such parent', new Sb_LinkKid__c(Boss__r = new Sb_Keyed__c(Ext__c = 'none')), 'Boss__c');
ins('both lookups, neither parent there', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none'), Maybe__r = new Sb_Keyed__c(Ext__c = 'nil')), 'Need__c');
ins('no such parent and a text too long', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none'), Note__c = 'x'.repeat(50)), 'Need__c');
ins('no such parent and a required field missing', new Sb_Link__c(Maybe__r = new Sb_Keyed__c(Ext__c = 'none')), 'Maybe__c');
Sb_Link__c link = new Sb_Link__c(Need__c = a.Id, Maybe__c = a.Id, Ext__c = 'L');
Sb_LinkKid__c kid = new Sb_LinkKid__c(Boss__c = a.Id);
insert link;
insert kid;
upd('required', new Sb_Link__c(Id = link.Id, Need__r = new Sb_Keyed__c(Ext__c = 'B')), 'Need__c');
upd('required, no such parent', new Sb_Link__c(Id = link.Id, Need__r = new Sb_Keyed__c(Ext__c = 'none')), 'Need__c');
upd('optional', new Sb_Link__c(Id = link.Id, Maybe__r = new Sb_Keyed__c(Ext__c = 'B')), 'Maybe__c');
upd('optional, no such parent', new Sb_Link__c(Id = link.Id, Maybe__r = new Sb_Keyed__c(Ext__c = 'none')), 'Maybe__c');
upd('master', new Sb_LinkKid__c(Id = kid.Id, Boss__r = new Sb_Keyed__c(Ext__c = 'B')), 'Boss__c');
upd('master, no such parent', new Sb_LinkKid__c(Id = kid.Id, Boss__r = new Sb_Keyed__c(Ext__c = 'none')), 'Boss__c');
void ups(String label, Sb_Link__c row, String field) {
    try {
        Database.UpsertResult r = Database.upsert(row, Sb_Link__c.Ext__c, false);
        show('upsert ' + label + ' created ' + r.isCreated(), row, field, r.getErrors());
    } catch (Exception e) { System.debug('upsert ' + label + ' threw ' + e.getTypeName() + ' ' + clean(e.getMessage())); }
}
ups('new, required', new Sb_Link__c(Ext__c = 'N', Need__r = new Sb_Keyed__c(Ext__c = 'A')), 'Need__c');
ups('new, no such parent', new Sb_Link__c(Ext__c = 'M', Need__r = new Sb_Keyed__c(Ext__c = 'none')), 'Need__c');
ups('held, required', new Sb_Link__c(Ext__c = 'L', Need__r = new Sb_Keyed__c(Ext__c = 'C')), 'Need__c');
ups('held, optional', new Sb_Link__c(Ext__c = 'L', Maybe__r = new Sb_Keyed__c(Ext__c = 'C')), 'Maybe__c');
ups('held, no such parent', new Sb_Link__c(Ext__c = 'L', Need__r = new Sb_Keyed__c(Ext__c = 'none')), 'Need__c');
Sb_LinkKid__c byId = new Sb_LinkKid__c(Id = kid.Id, Boss__r = new Sb_Keyed__c(Ext__c = 'C'));
upsert byId;
System.debug('upsert by Id ' + named(byId.Boss__c) + ' stored ' + named([SELECT Boss__c FROM Sb_LinkKid__c WHERE Id = :kid.Id].Boss__c));
try {
    insert new List<Sb_Link__c>{ new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'A')), new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none')) };
} catch (DmlException e) {
    System.debug(clean(e.getMessage()) + ' | ' + e.getNumDml() + ' ' + e.getDmlIndex(0) + ' ' + e.getDmlFieldNames(0) + ' ' + e.getDmlType(0));
}
