// All or none with 450 rows, refused in the first, second or third batch, in two of them, before and after the save, by a trigger, a field that is too long and a missing unique value: which batches still run, and the rows the exception lists.
Dml_Batch.reset();
void go(String title, List<Sb_Keyed__c> rows) {
    System.debug('--- ' + title);
    Dml_Batch.runs = 0;
    Integer dml = Limits.getDmlStatements();
    Integer counted = Limits.getDmlRows();
    Integer queries = Limits.getQueries();
    try {
        insert rows;
        System.debug('saved');
    } catch (Exception e) {
        Dml_Batch.caught('caught', e);
    }
    Integer ids = 0;
    for (Sb_Keyed__c r : rows) if (r.Id != null) ids++;
    System.debug('ids ' + ids + ' stored ' + [SELECT COUNT() FROM Sb_Keyed__c] + ' dml ' + (Limits.getDmlStatements() - dml) + ' rows ' + (Limits.getDmlRows() - counted) + ' queries ' + (Limits.getQueries() - queries) + ' runs ' + Dml_Batch.runs);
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
tooLong = Dml_Batch.keyed('r', 450);
tooLong[250].Note__c = 'x'.repeat(41);
tooLong[10].Note__c = 'x'.repeat(41);
go('too long in two', tooLong);
List<Sb_Keyed__c> same = Dml_Batch.keyed('r', 450);
same[250].Ext__c = 'r010';
go('a unique value of the first batch in the second', same);
Dml_Batch.throwBefore.add('r250');
go('thrown before in the second', Dml_Batch.keyed('r', 450));
Dml_Batch.throwAfter.add('r250');
go('thrown after in the second', Dml_Batch.keyed('r', 450));
