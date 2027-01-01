// Which refusal a save reports when a parent cannot be found and something else is wrong too: two such parents, an Id on an insert, an update without one, an upsert key; and the value the message shows.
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


ins('value, unique', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = ' NoNe ')), 'Need__c');
ins('value, not unique', new Sb_Link__c(Need__r = new Sb_Keyed__c(Code__c = ' NoNe ')), 'Need__c');
ins('value, name', new Sb_Link__c(Need__r = new Sb_Keyed__c(Name = ' NoNe ')), 'Need__c');
ins('value, number', new Sb_Link__c(Need__r = new Sb_Keyed__c(Num__c = 9.50)), 'Need__c');
ins('not unique, another case', new Sb_Link__c(Need__r = new Sb_Keyed__c(Code__c = 'ONCE')), 'Need__c');
ins('name, another case', new Sb_Link__c(Need__r = new Sb_Keyed__c(Name = 'A')), 'Need__c');
ins('name, spaces', new Sb_Link__c(Need__r = new Sb_Keyed__c(Name = ' a ')), 'Need__c');
ins('name null', new Sb_Link__c(Need__r = new Sb_Keyed__c(Name = null)), 'Need__c');
ins('name empty', new Sb_Link__c(Need__r = new Sb_Keyed__c(Name = '')), 'Need__c');
insert new Sb_Keyed__c(Name = 'a');
ins('name of two', new Sb_Link__c(Need__r = new Sb_Keyed__c(Name = 'a')), 'Need__c');
ins('maybe then need', new Sb_Link__c(Maybe__r = new Sb_Keyed__c(Ext__c = 'none'), Need__r = new Sb_Keyed__c(Ext__c = 'nil')), 'Need__c');
ins('need then maybe', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none'), Maybe__r = new Sb_Keyed__c(Ext__c = 'nil')), 'Need__c');
ins('need not there, maybe without a field', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'need'), Maybe__r = new Sb_Keyed__c()), 'Need__c');
ins('need without a field, maybe not there', new Sb_Link__c(Need__r = new Sb_Keyed__c(), Maybe__r = new Sb_Keyed__c(Ext__c = 'maybe')), 'Need__c');
ins('need two fields, maybe not there', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'A', Name = 'a'), Maybe__r = new Sb_Keyed__c(Ext__c = 'maybe')), 'Need__c');
ins('need id and parent, maybe not there', new Sb_Link__c(Need__c = a.Id, Need__r = new Sb_Keyed__c(Ext__c = 'A'), Maybe__r = new Sb_Keyed__c(Ext__c = 'maybe')), 'Need__c');
ins('need two records, maybe not there', new Sb_Link__c(Need__r = new Sb_Keyed__c(Code__c = 'twice'), Maybe__r = new Sb_Keyed__c(Code__c = 'maybe')), 'Need__c');
ins('need not there, maybe two records', new Sb_Link__c(Need__r = new Sb_Keyed__c(Code__c = 'nil'), Maybe__r = new Sb_Keyed__c(Code__c = 'twice')), 'Need__c');
ins('need not there, maybe null', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'need'), Maybe__r = new Sb_Keyed__c(Ext__c = null)), 'Need__c');
ins('need null, maybe not there', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = null), Maybe__r = new Sb_Keyed__c(Ext__c = 'maybe')), 'Need__c');
ins('need no key, maybe not there', new Sb_Link__c(Need__r = new Sb_Keyed__c(Note__c = 'x'), Maybe__r = new Sb_Keyed__c(Ext__c = 'maybe')), 'Need__c');
ins('need not there, maybe no key', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'need'), Maybe__r = new Sb_Keyed__c(Note__c = 'x')), 'Need__c');
List<String> lookups = new List<String>{ 'Dried', 'Other', 'Picked', 'Shaded', 'Soaked', 'Unshaded' };
for (Integer i = 0; i < lookups.size(); i++) {
    for (Integer j = i + 1; j < lookups.size(); j++) {
        Sb_Pick__c pick = new Sb_Pick__c();
        pick.putSObject(lookups[i] + '__r', new Sb_Nest__c(Name = lookups[i] + ' no'));
        pick.putSObject(lookups[j] + '__r', new Sb_Nest__c(Name = lookups[j] + ' no'));
        System.debug(lookups[i] + ' or ' + lookups[j] + ': ' + Database.insert(pick, false).getErrors()[0].getMessage());
    }
}
Sb_Link__c link = new Sb_Link__c(Need__c = a.Id, Ext__c = 'L');
insert link;
ins('an id on an insert', new Sb_Link__c(Id = link.Id, Need__r = new Sb_Keyed__c(Ext__c = 'none')), 'Need__c');
upd('no id', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none')), 'Need__c');
Sb_Link__c gone = new Sb_Link__c(Need__c = a.Id);
insert gone;
delete gone;
gone = new Sb_Link__c(Id = gone.Id, Need__r = new Sb_Keyed__c(Ext__c = 'none'));
upd('a deleted row', gone, 'Need__c');
void key(String label, List<Sb_Link__c> rows) {
    for (Database.UpsertResult r : Database.upsert(rows, Sb_Link__c.Ext__c, false)) System.debug(label + ' ' + (r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' ' + clean(r.getErrors()[0].getMessage())));
}
key('upsert without a key', new List<Sb_Link__c>{ new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none')) });
key('upsert of a key twice', new List<Sb_Link__c>{ new Sb_Link__c(Ext__c = 'K', Need__r = new Sb_Keyed__c(Ext__c = 'none')), new Sb_Link__c(Ext__c = 'K', Need__r = new Sb_Keyed__c(Ext__c = 'A')) });
void all(String label, List<Sb_Link__c> rows) {
    try { insert rows; System.debug(label + ' saved'); } catch (DmlException e) {
        List<String> out = new List<String>();
        for (Integer i = 0; i < e.getNumDml(); i++) out.add(e.getDmlIndex(i) + ' ' + e.getDmlType(i) + ' ' + clean(e.getDmlMessage(i)));
        System.debug(label + ' ' + String.join(out, ' ; '));
    }
}
all('all: missing, not there', new List<Sb_Link__c>{ new Sb_Link__c(Note__c = 'sblink show'), new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none')) });
all('all: not there, id', new List<Sb_Link__c>{ new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none')), new Sb_Link__c(Id = link.Id, Need__c = a.Id) });
all('all: not there, not there', new List<Sb_Link__c>{ new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'none')), new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'nil')) });
link.Need__r = new Sb_Keyed__c(Ext__c = 'none');
delete link;
System.debug('deleted');
