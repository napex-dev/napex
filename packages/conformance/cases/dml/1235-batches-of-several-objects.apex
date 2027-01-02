// One list of two objects, more than 200 rows in all: a run of one object is cut at 200, and where the next object starts. Then ten runs of objects with a batch more.
List<SObject> mix(List<Integer> blocks) {
    List<SObject> rows = new List<SObject>();
    Boolean parent = false;
    for (Integer size : blocks) {
        for (Integer i = 0; i < size; i++) {
            String code = Dml_Batch.code('m', rows.size());
            if (parent) rows.add(new Sb_Parent__c(Name = code)); else rows.add(new Sb_Keyed__c(Code__c = code));
        }
        parent = !parent;
    }
    return rows;
}
for (List<Integer> blocks : new List<List<Integer>>{
    new List<Integer>{ 250, 250 },
    new List<Integer>{ 150, 10, 150 },
    new List<Integer>{ 150, 100, 100, 50 },
    new List<Integer>{ 1, 1, 1, 1, 1, 1, 1, 1, 1, 250 }
}) {
    System.debug('--- insert ' + blocks);
    List<SObject> rows = mix(blocks);
    Dml_Batch.reset();
    try {
        insert rows;
        update rows;
        delete rows;
    } catch (Exception e) {
        Dml_Batch.caught('mix', e);
    }
}
