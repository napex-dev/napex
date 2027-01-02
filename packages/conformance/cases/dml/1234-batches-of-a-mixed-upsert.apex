// An upsert of 450 rows that inserts some and updates others: which rows share a trigger run, when they alternate, when the new ones come first, last, and in blocks, matched by Id and by an external Id.
void go(String title, Integer count, List<Integer> blocks, Boolean byKey) {
    List<Sb_Keyed__c> rows = Dml_Batch.keyed('r', count);
    List<Sb_Keyed__c> stored = new List<Sb_Keyed__c>();
    Integer at = 0;
    Boolean held = false;
    Integer block = 0;
    while (at < count) {
        Integer size = blocks[Math.mod(block++, blocks.size())];
        for (Integer i = 0; i < size && at < count; i++) {
            if (held) stored.add(rows[at]);
            at++;
        }
        held = !held;
    }
    Dml_Batch.quietly('insert', stored);
    if (byKey) {
        rows = Dml_Batch.keyed('r', count);
    }
    System.debug('--- ' + title + ' held ' + stored.size());
    Dml_Batch.reset();
    if (byKey) upsert rows Ext__c; else upsert rows;
    Integer created = 0;
    for (Sb_Keyed__c r : rows) if (r.Id != null) created++;
    System.debug('ids ' + created);
    Dml_Batch.quietly('delete', rows);
}
go('alternating by Id', 450, new List<Integer>{ 1, 1 }, false);
go('alternating by key', 450, new List<Integer>{ 1, 1 }, true);
go('new first', 450, new List<Integer>{ 250, 200 }, false);
go('held first', 450, new List<Integer>{ 0, 250, 200, 1000 }, false);
go('blocks of 150', 450, new List<Integer>{ 150, 150 }, true);
go('blocks of 30', 420, new List<Integer>{ 30, 30 }, false);
go('one new in the second batch', 420, new List<Integer>{ 0, 300, 1, 500 }, false);
