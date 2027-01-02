// 450 rows in one statement of each verb: the size and order of the trigger runs, the static count across them, what each sees stored, and the limits. Then 200, 201 and 400 rows, and Database methods.
Dml_Batch.enabled = true;
Dml_Batch.limitsToo = true;
List<Sb_Keyed__c> rows = Dml_Batch.keyed('r', 450);
insert rows;
System.debug('insert done ' + Limits.getDmlStatements() + ' ' + Limits.getDmlRows());
for (Sb_Keyed__c r : rows) r.Note__c = 'two';
update rows;
System.debug('update done ' + Limits.getDmlStatements() + ' ' + Limits.getDmlRows());
upsert rows;
System.debug('upsert done ' + Limits.getDmlStatements() + ' ' + Limits.getDmlRows());
delete rows;
System.debug('delete done ' + Limits.getDmlStatements() + ' ' + Limits.getDmlRows());
undelete rows;
System.debug('undelete done ' + Limits.getDmlStatements() + ' ' + Limits.getDmlRows());
Database.update(rows, false);
Database.delete(rows, false);
Dml_Batch.limitsToo = false;
for (Integer n : new List<Integer>{ 200, 201, 400 }) {
    System.debug('insert of ' + n);
    List<Sb_Keyed__c> more = Dml_Batch.keyed('n' + n + '-', n);
    insert more;
    Dml_Batch.quietly('delete', more);
}
