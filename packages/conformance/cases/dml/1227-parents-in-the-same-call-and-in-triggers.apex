// A parent saved in the same list as its child, a deleted parent, rows saved in part, and what triggers see of a lookup set through the external Id of its parent (trigger Dml_LinkTrg).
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

List<SObject> both = new List<SObject>{ new Sb_Keyed__c(Name = 'd', Ext__c = 'D'), new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'D')) };
try {
    insert both;
    System.debug('parent first: field ' + both[1].get('Need__c') + ' stored ' + ([SELECT Need__c FROM Sb_Link__c WHERE Id = :both[1].Id].Need__c == both[0].Id));
} catch (DmlException e) { System.debug('parent first ' + clean(e.getMessage())); }
both = new List<SObject>{ new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'E')), new Sb_Keyed__c(Name = 'e', Ext__c = 'E') };
try {
    insert both;
    System.debug('child first: ' + (both[0].get('Need__c') == both[1].Id));
} catch (DmlException e) { System.debug('child first ' + clean(e.getMessage())); }
delete b;
ins('deleted parent', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'B')), 'Need__c');
ins('trigger shows', new Sb_Link__c(Note__c = 'sblink show', Need__r = new Sb_Keyed__c(Ext__c = 'A')), 'Need__c');
ins('trigger shows, no such parent', new Sb_Link__c(Note__c = 'sblink show', Need__r = new Sb_Keyed__c(Ext__c = 'none')), 'Need__c');
ins('trigger shows, id and name', new Sb_Link__c(Note__c = 'sblink show', Need__c = a.Id, Need__r = new Sb_Keyed__c(Name = 'x')), 'Need__c');
ins('trigger sets a parent', new Sb_Link__c(Note__c = 'sblink parent', Need__c = a.Id), 'Maybe__c');
ins('trigger sets a parent of a required lookup', new Sb_Link__c(Note__c = 'sblink need'), 'Need__c');
ins('trigger changes the id', new Sb_Link__c(Note__c = 'sblink id', Need__c = a.Id, Maybe__r = new Sb_Keyed__c(Ext__c = 'A')), 'Maybe__c');
Sb_Link__c link = new Sb_Link__c(Need__c = a.Id);
insert link;
upd('trigger shows', new Sb_Link__c(Id = link.Id, Note__c = 'sblink show', Maybe__r = new Sb_Keyed__c(Ext__c = 'C')), 'Maybe__c');
List<Sb_Link__c> rows = new List<Sb_Link__c>{
    new Sb_Link__c(Note__c = 'sblink show', Need__r = new Sb_Keyed__c(Ext__c = 'A')),
    new Sb_Link__c(Note__c = 'sblink show', Need__r = new Sb_Keyed__c(Ext__c = 'none')),
    new Sb_Link__c(Note__c = 'sblink show', Need__r = new Sb_Keyed__c(Ext__c = 'C'))
};
Integer queries = Limits.getQueries();
List<Database.SaveResult> saved = Database.insert(rows, false);
System.debug('queries ' + (Limits.getQueries() - queries));
for (Integer i = 0; i < rows.size(); i++) show('partial ' + i, rows[i], 'Need__c', saved[i].getErrors());
