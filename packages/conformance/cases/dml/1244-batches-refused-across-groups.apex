// All or none refused in one group of a call: the next object's rows, and the updates of an upsert whose inserts fail, and the other way. Also with a list of fewer than 200 rows.
void go(String title, List<SObject> rows, String verb) {
    System.debug('--- ' + title);
    Dml_Batch.runs = 0;
    try {
        if (verb == 'insert') insert rows;
        if (verb == 'update') update rows;
        if (verb == 'upsert') upsert (List<Sb_Keyed__c>) rows;
        if (verb == 'key') upsert (List<Sb_Keyed__c>) rows Ext__c;
        System.debug('saved');
    } catch (Exception e) {
        Dml_Batch.caught('caught', e);
    }
    Dml_Batch.reset();
}
List<SObject> two(Integer first, Integer second) {
    List<SObject> rows = new List<SObject>();
    for (Integer i = 0; i < first; i++) rows.add(new Sb_Keyed__c(Code__c = Dml_Batch.code('r', i)));
    for (Integer i = 0; i < second; i++) rows.add(new Sb_Parent__c(Name = Dml_Batch.code('p', i)));
    return rows;
}
Dml_Batch.reset();
for (String bad : new List<String>{ 'r001', 'p001' }) {
    Dml_Batch.failBefore.add(bad);
    go('3 and 3, before ' + bad, two(3, 3), 'insert');
    Dml_Batch.failAfter.add(bad);
    go('3 and 3, after ' + bad, two(3, 3), 'insert');
    Dml_Batch.throwBefore.add(bad);
    go('3 and 3, thrown ' + bad, two(3, 3), 'insert');
}
Dml_Batch.failBefore.add('r010');
Dml_Batch.failBefore.add('p001');
go('250 and 3, two refused', two(250, 3), 'insert');
List<Sb_Keyed__c> rows = Dml_Batch.keyed('r', 6);
Dml_Batch.quietly('insert', new List<SObject>{ rows[1], rows[3], rows[5] });
for (String bad : new List<String>{ 'r002', 'r003' }) {
    for (Integer i : new List<Integer>{ 0, 2, 4 }) rows[i].Id = null;
    Dml_Batch.failBefore.add(bad);
    go('upsert, before ' + bad, rows, 'upsert');
    for (Integer i : new List<Integer>{ 0, 2, 4 }) System.debug('id ' + (rows[i].Id != null));
}
List<Sb_Keyed__c> keys = Dml_Batch.keyed('r', 6);
keys[2].Ext__c = null;
go('upsert by key, one without', keys, 'key');
keys = Dml_Batch.keyed('r', 6);
keys[2].Ext__c = 'r004';
keys[0].Note__c = 'x'.repeat(41);
go('upsert by key, two alike and one too long', keys, 'key');
keys = Dml_Batch.keyed('r', 6);
keys[2].Ext__c = 'r004';
Dml_Batch.failBefore.add('r003');
go('upsert by key, two alike and one refused', keys, 'key');
// next transaction
// The Ids that an upsert by key and refused in its second batch leaves on the caller's records, of rows it inserted and rows it matched, and the same for a partial one.
List<Sb_Keyed__c> held = Dml_Batch.keyed('q', 201);
List<Sb_Keyed__c> stored = new List<Sb_Keyed__c>();
for (Integer i = 0; i < 100; i++) stored.add(held[i]);
Dml_Batch.quietly('insert', stored);
Dml_Batch.reset();
Dml_Batch.failBefore.add('q200');
for (Boolean allOrNone : new List<Boolean>{ true, false }) {
    List<Sb_Keyed__c> byKey = Dml_Batch.keyed('q', 201);
    Dml_Batch.runs = 0;
    try { Database.upsert(byKey, Sb_Keyed__c.Ext__c, allOrNone); } catch (Exception e) { Dml_Batch.caught('caught', e); }
    System.debug('matched ' + (byKey[5].Id != null) + ' inserted ' + (byKey[150].Id != null) + ' refused ' + (byKey[200].Id != null));
}
