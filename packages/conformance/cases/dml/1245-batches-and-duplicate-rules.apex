// A duplicate rule that blocks, over two rows with one code: in one batch of a call and in two, and against a row stored before.
void go(String title, Integer other, Boolean allOrNone) {
    List<Sb_Dupe__c> rows = new List<Sb_Dupe__c>();
    for (Integer i = 0; i < 250; i++) rows.add(new Sb_Dupe__c(Name = 'd' + i, Code__c = 'code' + i));
    rows[other].Code__c = 'code10';
    Savepoint sp = Database.setSavepoint();
    try {
        List<Database.SaveResult> results = Database.insert(rows, allOrNone);
        Dml_Batch.failures(title, results);
    } catch (Exception e) {
        Dml_Batch.caught(title, e);
    }
    Database.rollback(sp);
}
for (Boolean allOrNone : new List<Boolean>{ true, false }) {
    go('one batch ' + allOrNone, 20, allOrNone);
    go('two batches ' + allOrNone, 240, allOrNone);
}
