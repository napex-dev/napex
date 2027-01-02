// The ten chunks of a statement over several objects: batches of 200 count, a list of one object has no such limit. Without a trigger that logs, as a chunk is seen from the error alone.
List<SObject> mix(List<Integer> blocks) {
    List<SObject> rows = new List<SObject>();
    Boolean parent = false;
    for (Integer size : blocks) {
        for (Integer i = 0; i < size; i++) rows.add(parent ? (SObject) new Sb_Parent__c(Name = 'm') : (SObject) new Sb_Keyed__c(Code__c = 'm'));
        parent = !parent;
    }
    return rows;
}
for (List<Integer> blocks : new List<List<Integer>>{
    new List<Integer>{ 1, 1, 1, 1, 1, 1, 1, 1, 200 },
    new List<Integer>{ 1, 1, 1, 1, 1, 1, 1, 1, 201 },
    new List<Integer>{ 1, 1, 1, 1, 1, 1, 1, 1, 401 },
    new List<Integer>{ 1, 1, 1, 1, 1, 1, 1, 1, 1, 201 },
    new List<Integer>{ 1001, 801 }
}) {
    List<SObject> rows = mix(blocks);
    Savepoint sp = Database.setSavepoint();
    String out = '' + blocks;
    try { insert rows; out += ' inserted'; } catch (Exception e) { out += ' insert ' + e.getMessage(); }
    if (rows[0].Id != null) {
        try { delete rows; out += ' deleted'; } catch (Exception e) { out += ' delete ' + e.getMessage(); }
    }
    System.debug(out);
    Database.rollback(sp);
}
// next transaction
List<SObject> mix(List<Integer> blocks) {
    List<SObject> rows = new List<SObject>();
    Boolean parent = false;
    for (Integer size : blocks) {
        for (Integer i = 0; i < size; i++) rows.add(parent ? (SObject) new Sb_Parent__c(Name = 'm') : (SObject) new Sb_Keyed__c(Code__c = 'm'));
        parent = !parent;
    }
    return rows;
}
for (List<Integer> blocks : new List<List<Integer>>{
    new List<Integer>{ 1000, 1000 },
    new List<Integer>{ 2100 }
}) {
    List<SObject> rows = mix(blocks);
    Savepoint sp = Database.setSavepoint();
    String out = '' + blocks;
    try { insert rows; out += ' inserted'; } catch (Exception e) { out += ' insert ' + e.getMessage(); }
    if (rows[0].Id != null) {
        try { delete rows; out += ' deleted'; } catch (Exception e) { out += ' delete ' + e.getMessage(); }
    }
    System.debug(out);
    Database.rollback(sp);
}
