// Which fields of a parent record name it in a save: each kind of external Id, its Id, other fields, several at once, none, null, and a value two records have.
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

Map<String, Sb_Keyed__c> parents = new Map<String, Sb_Keyed__c>{
    'external id in another case' => new Sb_Keyed__c(Ext__c = 'a'),
    'external id with spaces' => new Sb_Keyed__c(Ext__c = ' A '),
    'external id null' => new Sb_Keyed__c(Ext__c = null),
    'external id empty' => new Sb_Keyed__c(Ext__c = ''),
    'number' => new Sb_Keyed__c(Num__c = 1.5),
    'number of another scale' => new Sb_Keyed__c(Num__c = 2.00),
    'number, none' => new Sb_Keyed__c(Num__c = 9),
    'not unique, one' => new Sb_Keyed__c(Code__c = 'once'),
    'not unique, two' => new Sb_Keyed__c(Code__c = 'twice'),
    'not unique, none' => new Sb_Keyed__c(Code__c = 'none'),
    'unique, no external id' => new Sb_Keyed__c(Solo__c = 'sa'),
    'unique, no external id, another case' => new Sb_Keyed__c(Solo__c = 'SA'),
    'name' => new Sb_Keyed__c(Name = 'a'),
    'plain field' => new Sb_Keyed__c(Note__c = 'a'),
    'plain field null' => new Sb_Keyed__c(Note__c = null),
    'no field' => new Sb_Keyed__c(),
    'id' => new Sb_Keyed__c(Id = a.Id),
    'id and external id of one' => new Sb_Keyed__c(Id = a.Id, Ext__c = 'A'),
    'id and external id of two' => new Sb_Keyed__c(Id = a.Id, Ext__c = 'B'),
    'id and name' => new Sb_Keyed__c(Id = a.Id, Name = 'a'),
    'id and plain field' => new Sb_Keyed__c(Id = a.Id, Note__c = 'x'),
    'external id and name' => new Sb_Keyed__c(Ext__c = 'A', Name = 'a'),
    'name and external id' => new Sb_Keyed__c(Name = 'a', Ext__c = 'A'),
    'external id and plain field' => new Sb_Keyed__c(Ext__c = 'A', Note__c = 'x'),
    'external id and plain field null' => new Sb_Keyed__c(Ext__c = 'A', Note__c = null),
    'external id null and plain field' => new Sb_Keyed__c(Ext__c = null, Note__c = 'x'),
    'two external ids of one' => new Sb_Keyed__c(Ext__c = 'A', Num__c = 1.5),
    'two external ids of two' => new Sb_Keyed__c(Ext__c = 'A', Num__c = 2),
    'external id and another null' => new Sb_Keyed__c(Ext__c = 'A', Num__c = null)
};
for (String label : parents.keySet()) {
    ins('optional, ' + label, new Sb_Link__c(Need__c = c.Id, Maybe__r = parents.get(label)), 'Maybe__c');
}
for (String label : parents.keySet()) {
    ins('required, ' + label, new Sb_Link__c(Need__r = parents.get(label)), 'Need__c');
}
