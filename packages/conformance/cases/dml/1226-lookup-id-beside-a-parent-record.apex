// A lookup whose Id and parent record are both set, or whose Id or parent is set to null, in an insert and an update; and the parent record of a queried row.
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

ins('same', new Sb_Link__c(Need__c = a.Id, Need__r = new Sb_Keyed__c(Ext__c = 'A')), 'Need__c');
ins('other', new Sb_Link__c(Need__c = a.Id, Need__r = new Sb_Keyed__c(Ext__c = 'B')), 'Need__c');
ins('other, parent first', new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'B'), Need__c = a.Id), 'Need__c');
ins('id and no such parent', new Sb_Link__c(Need__c = a.Id, Need__r = new Sb_Keyed__c(Ext__c = 'none')), 'Need__c');
ins('id null', new Sb_Link__c(Need__c = null, Need__r = new Sb_Keyed__c(Ext__c = 'B')), 'Need__c');
Sb_Link__c nulled = new Sb_Link__c(Need__c = a.Id);
nulled.putSObject('Need__r', null);
ins('parent null', nulled, 'Need__c');
nulled = new Sb_Link__c();
nulled.putSObject('Need__r', null);
ins('only parent null', nulled, 'Need__c');
ins('optional, other', new Sb_Link__c(Need__c = a.Id, Maybe__c = a.Id, Maybe__r = new Sb_Keyed__c(Ext__c = 'B')), 'Maybe__c');
ins('optional, id null', new Sb_Link__c(Need__c = a.Id, Maybe__c = null, Maybe__r = new Sb_Keyed__c(Ext__c = 'B')), 'Maybe__c');
ins('a saved parent', new Sb_Link__c(Need__c = a.Id, Need__r = a), 'Need__c');
ins('only a saved parent', new Sb_Link__c(Need__r = a), 'Need__c');
Sb_Link__c link = new Sb_Link__c(Need__c = a.Id, Maybe__c = a.Id);
insert link;
upd('other', new Sb_Link__c(Id = link.Id, Maybe__c = a.Id, Maybe__r = new Sb_Keyed__c(Ext__c = 'B')), 'Maybe__c');
upd('id null', new Sb_Link__c(Id = link.Id, Maybe__c = null, Maybe__r = new Sb_Keyed__c(Ext__c = 'B')), 'Maybe__c');
upd('back', new Sb_Link__c(Id = link.Id, Maybe__c = a.Id), 'Maybe__c');
nulled = new Sb_Link__c(Id = link.Id);
nulled.putSObject('Maybe__r', null);
upd('only parent null', nulled, 'Maybe__c');
Sb_Link__c again = new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = 'A'));
ins('first save', again, 'Need__c');
upd('second save of it', again, 'Need__c');
again.Need__r = new Sb_Keyed__c(Ext__c = 'B');
upd('with another parent', again, 'Need__c');
again.Need__c = c.Id;
upd('with another id', again, 'Need__c');
Sb_Link__c queried() {
    return [SELECT Id, Need__c, Maybe__c, Maybe__r.Ext__c, Maybe__r.Name FROM Sb_Link__c WHERE Id = :link.Id];
}
upd('back', new Sb_Link__c(Id = link.Id, Maybe__c = a.Id), 'Maybe__c');
upd('queried, unchanged', queried(), 'Maybe__c');
Sb_Link__c q = queried();
q.Maybe__c = b.Id;
upd('queried, another id', q, 'Maybe__c');
q = queried();
q.Maybe__c = null;
upd('queried, id null', q, 'Maybe__c');
upd('back', new Sb_Link__c(Id = link.Id, Maybe__c = a.Id), 'Maybe__c');
q = queried();
q.Maybe__r.Ext__c = 'C';
upd('queried, external id of the parent changed', q, 'Maybe__c');
q = queried();
q.Maybe__r = new Sb_Keyed__c(Ext__c = 'C');
upd('queried, another parent', q, 'Maybe__c');
q = [SELECT Id, Maybe__r.Ext__c FROM Sb_Link__c WHERE Id = :link.Id];
upd('queried with only the parent', q, 'Maybe__c');
q = [SELECT Id, Maybe__r.Ext__c FROM Sb_Link__c WHERE Id = :link.Id];
q.Maybe__c = b.Id;
upd('queried with only the parent, id set', q, 'Maybe__c');
q = [SELECT Id, Maybe__r.Ext__c FROM Sb_Link__c WHERE Id = :link.Id];
q.Maybe__c = null;
upd('queried with only the parent, id null', q, 'Maybe__c');
q = queried();
upd('queried without a parent', q, 'Maybe__c');
q.Maybe__c = a.Id;
upd('queried without a parent, id set', q, 'Maybe__c');
q = [SELECT Id, Maybe__c FROM Sb_Link__c WHERE Id = :link.Id];
q.Maybe__r = new Sb_Keyed__c(Ext__c = 'B');
upd('queried id, parent set', q, 'Maybe__c');
