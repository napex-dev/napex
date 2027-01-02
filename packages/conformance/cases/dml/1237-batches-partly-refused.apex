// allOrNone false with 450 rows and a failing row in one batch or in two: which rows are tried again and in what order, the counts, and the rows stored.
Dml_Batch.reset();
void go(String title, List<Sb_Keyed__c> rows) {
    System.debug('--- ' + title);
    Savepoint sp = Database.setSavepoint();
    Dml_Batch.runs = 0;
    Integer dml = Limits.getDmlStatements();
    Integer counted = Limits.getDmlRows();
    Integer queries = Limits.getQueries();
    try {
        Dml_Batch.failures('insert', Database.insert(rows, false));
    } catch (Exception e) {
        Dml_Batch.caught('caught', e);
    }
    System.debug('stored ' + [SELECT COUNT() FROM Sb_Keyed__c] + ' dml ' + (Limits.getDmlStatements() - dml) + ' rows ' + (Limits.getDmlRows() - counted) + ' queries ' + (Limits.getQueries() - queries) + ' runs ' + Dml_Batch.runs);
    Database.rollback(sp);
    Dml_Batch.reset();
}
for (List<String> bad : new List<List<String>>{ new List<String>{ 'r010' }, new List<String>{ 'r250' }, new List<String>{ 'r430' }, new List<String>{ 'r010', 'r430' }, new List<String>{ 'r010', 'r020', 'r250' } }) {
    Dml_Batch.failBefore.addAll(bad);
    go('before ' + bad, Dml_Batch.keyed('r', 450));
    Dml_Batch.failAfter.addAll(bad);
    go('after ' + bad, Dml_Batch.keyed('r', 450));
}
Dml_Batch.failBefore.add('r010');
Dml_Batch.failAfter.add('r250');
go('before in the first, after in the second', Dml_Batch.keyed('r', 450));
List<Sb_Keyed__c> tooLong = Dml_Batch.keyed('r', 450);
tooLong[250].Note__c = 'x'.repeat(41);
go('too long in the second', tooLong);
Dml_Batch.throwBefore.add('r250');
go('thrown before in the second', Dml_Batch.keyed('r', 450));
Dml_Batch.throwAfter.add('r250');
go('thrown after in the second', Dml_Batch.keyed('r', 450));
