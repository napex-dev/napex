// A delete and an undelete of 250 rows in a List<SObject>, alone and with a row of another object before, among and after them, from a list of Ids, with allOrNone false, and refused in part. Then an update for comparison.
List<SObject> mixed(Integer count) {
    List<SObject> rows = new List<SObject>();
    for (Sb_Keyed__c r : Dml_Batch.keyed('r', count)) rows.add(r);
    return rows;
}
List<SObject> one = mixed(250);
Dml_Batch.quietly('insert', one);
Dml_Batch.reset();
System.debug('--- one object');
delete one;
undelete one;
List<Id> ids = new List<Id>();
for (SObject s : one) ids.add(s.Id);
System.debug('--- one object by Id');
Database.delete(ids);
Database.undelete(ids);
Dml_Batch.failAfter.add('r240');
List<Database.DeleteResult> deleted = Database.delete(one, false);
System.debug('kept ' + deleted[240].isSuccess() + ' ' + [SELECT COUNT() FROM Sb_Keyed__c]);
try { delete [SELECT Id FROM Sb_Keyed__c]; System.debug('deleted'); } catch (Exception e) { Dml_Batch.caught('refused', e); }
Dml_Batch.reset();
Database.undelete(ids, false);
for (List<Integer> at : new List<List<Integer>>{ new List<Integer>{ 250 }, new List<Integer>{ 0 }, new List<Integer>{ 100 } }) {
    System.debug('--- another object at ' + at[0]);
    List<SObject> two = new List<SObject>();
    Sb_Dupe__c other = new Sb_Dupe__c(Name = 'other');
    Dml_Batch.quietly('insert', new List<SObject>{ other });
    for (Integer i = 0; i < 250; i++) {
        if (i == at[0]) two.add(other);
        two.add(one[i]);
    }
    if (at[0] == 250) two.add(other);
    Dml_Batch.reset();
    delete two;
    undelete two;
    if (at[0] == 250) {
        List<Id> twoIds = new List<Id>();
        for (SObject s : two) twoIds.add(s.Id);
        Database.delete(twoIds);
        Database.undelete(twoIds);
    }
    update two;
    Dml_Batch.quietly('delete', new List<SObject>{ other });
}
// next transaction
// A row of the first batch refused in a list of two objects, 250 of each.
List<SObject> two = new List<SObject>();
for (Sb_Keyed__c r : Dml_Batch.keyed('s', 250)) two.add(r);
for (Integer i = 0; i < 250; i++) two.add(new Sb_Parent__c(Name = Dml_Batch.code('p', i)));
Dml_Batch.quietly('insert', two);
Dml_Batch.reset();
for (Boolean allOrNone : new List<Boolean>{ true, false }) {
    Dml_Batch.runs = 0;
    Dml_Batch.failAfter.add('s010');
    System.debug('--- delete refused, all or none ' + allOrNone);
    try { Database.delete(two, allOrNone); System.debug('left ' + [SELECT COUNT() FROM Sb_Keyed__c] + ' ' + [SELECT COUNT() FROM Sb_Parent__c]); } catch (Exception e) { Dml_Batch.caught('caught', e); }
}
// next transaction
// An undelete of two objects that alternate runs the triggers of one once, with all its rows.
List<SObject> rows = new List<SObject>();
for (Sb_Keyed__c r : Dml_Batch.keyed('t', 6)) {
    rows.add(r);
    rows.add(new Sb_Dupe__c(Name = r.Code__c, Code__c = r.Code__c));
}
for (SObject r : rows) insert r;
for (SObject r : rows) delete r;
Dml_Batch.reset();
undelete rows;
