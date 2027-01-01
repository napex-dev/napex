// The parent record of a cloned row, and a save of the clone: each form of clone and a JSON copy, of a queried row, of one built with a saved parent and of one built with an external Id.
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

Sb_Link__c link = new Sb_Link__c(Need__c = a.Id, Maybe__c = b.Id);
insert link;
Map<String, Sb_Link__c> sources = new Map<String, Sb_Link__c>{
    'queried' => [SELECT Id, Need__c, Maybe__c, Maybe__r.Ext__c FROM Sb_Link__c WHERE Id = :link.Id],
    'queried with a name' => [SELECT Id, Need__c, Maybe__c, Maybe__r.Name, Maybe__r.Ext__c FROM Sb_Link__c WHERE Id = :link.Id],
    'queried without the id' => [SELECT Id, Need__c, Maybe__r.Ext__c FROM Sb_Link__c WHERE Id = :link.Id],
    'saved parent' => new Sb_Link__c(Need__c = a.Id, Maybe__c = b.Id, Maybe__r = b),
    'external id' => new Sb_Link__c(Need__c = a.Id, Maybe__r = new Sb_Keyed__c(Ext__c = 'B')),
    'id only' => new Sb_Link__c(Need__c = a.Id, Maybe__c = b.Id, Maybe__r = new Sb_Keyed__c(Id = b.Id))
};
void copied(String label, Sb_Link__c row) {
    System.debug(label + ': parent id ' + named(row.Maybe__r.Id) + ' fields ' + row.Maybe__r.getPopulatedFieldsAsMap().keySet().size() + ' maybe ' + (row.getPopulatedFieldsAsMap().containsKey('Maybe__c') ? named(row.Maybe__c) : 'not set'));
    ins(label, row, 'Maybe__c');
}
for (String source : sources.keySet()) {
    Sb_Link__c row = sources.get(source);
    copied(source + ', clone()', row.clone());
    copied(source + ', clone(false, true)', row.clone(false, true));
    copied(source + ', clone(false, false)', row.clone(false, false));
    copied(source + ', deepClone()', new List<Sb_Link__c>{ row }.deepClone()[0]);
    Sb_Link__c kept = row.clone(true, true);
    kept.Id = null;
    copied(source + ', clone(true, true)', kept);
    kept = new List<Sb_Link__c>{ row }.deepClone(true)[0];
    kept.Id = null;
    copied(source + ', deepClone(true)', kept);
    Sb_Link__c parsed = (Sb_Link__c) JSON.deserialize(JSON.serialize(row), Sb_Link__c.class);
    parsed.Id = null;
    copied(source + ', json', parsed);
}
