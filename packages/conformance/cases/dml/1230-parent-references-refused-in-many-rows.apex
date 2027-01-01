// Parent references a save refuses: two in each of many rows, in an upsert of all or none and in part, by a case-sensitive external Id; and one a save in user mode finds.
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
Sb_Keyed__c a = new Sb_Keyed__c(Name = 'a', Ext__c = 'A', Code__c = 'twice', Num__c = 1.5, Tight__c = 'Ab');
Sb_Keyed__c b = new Sb_Keyed__c(Name = 'b', Ext__c = 'B', Code__c = 'twice', Num__c = 2, Solo__c = 'sb');
Sb_Keyed__c c = new Sb_Keyed__c(Name = 'c', Ext__c = 'C', Code__c = 'once');
insert new List<Sb_Keyed__c>{ a, b, c };
names.put(a.Id, 'a');
names.put(b.Id, 'b');
names.put(c.Id, 'c');


ins('case-sensitive', new Sb_Link__c(Need__r = new Sb_Keyed__c(Tight__c = 'Ab')), 'Need__c');
ins('case-sensitive, spaces', new Sb_Link__c(Need__r = new Sb_Keyed__c(Tight__c = ' Ab ')), 'Need__c');
ins('case-sensitive, another case', new Sb_Link__c(Need__r = new Sb_Keyed__c(Tight__c = 'aB')), 'Need__c');
ins('case-sensitive, not there', new Sb_Link__c(Need__r = new Sb_Keyed__c(Tight__c = ' NoNe ')), 'Need__c');
ins('id null', new Sb_Link__c(Need__r = new Sb_Keyed__c(Id = null, Ext__c = 'A')), 'Need__c');
ins('only an id, null', new Sb_Link__c(Need__r = new Sb_Keyed__c(Id = null)), 'Need__c');
ins('only an id, null, optional', new Sb_Link__c(Need__c = a.Id, Maybe__r = new Sb_Keyed__c(Id = null)), 'Maybe__c');
ins('spaces only', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = '  ')), 'Need__c');
List<Sb_Link__c> many = new List<Sb_Link__c>();
for (Integer i = 0; i < 15; i++) many.add(new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'need' + i), Maybe__r = new Sb_Keyed__c(Ext__c = 'away' + i)));
for (Database.SaveResult r : Database.insert(many, false)) System.debug('many ' + r.getErrors().size() + ' ' + r.getErrors()[0].getMessage());
void ups(String label, List<Sb_Link__c> rows, Boolean keyed) {
    try {
        List<Database.UpsertResult> results = keyed ? Database.upsert(rows, Sb_Link__c.Ext__c, true) : Database.upsert(rows, true);
        System.debug(label + ' saved');
    } catch (DmlException e) {
        List<String> out = new List<String>();
        for (Integer i = 0; i < e.getNumDml(); i++) out.add(e.getDmlIndex(i) + ' ' + e.getDmlType(i) + ' ' + clean(e.getDmlMessage(i)));
        System.debug(label + ' ' + String.join(out, ' ; '));
    }
}
List<Sb_Link__c> mixed(Boolean keyed) {
    return new List<Sb_Link__c>{
        new Sb_Link__c(Ext__c = keyed ? '1' : null, Note__c = 'sblink show', Need__c = a.Id),
        new Sb_Link__c(Ext__c = keyed ? '2' : null, Note__c = 'sblink show'),
        new Sb_Link__c(Ext__c = keyed ? '3' : null, Note__c = 'sblink show', Need__r = new Sb_Keyed__c(Ext__c = 'none'))
    };
}
ups('upsert by key', mixed(true), true);
ups('upsert by id', mixed(false), false);
for (Database.UpsertResult r : Database.upsert(mixed(false), false)) System.debug('upsert in part ' + r.isSuccess() + ' created ' + r.isCreated() + ' ' + (r.isSuccess() ? '' : clean(r.getErrors()[0].getMessage())));
Sb_Link__c mine = new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'A'));
insert as user mine;
System.debug('user mode ' + named([SELECT Need__c FROM Sb_Link__c WHERE Id = :mine.Id].Need__c));
