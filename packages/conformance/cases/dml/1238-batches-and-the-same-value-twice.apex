// One unique value or one external Id key in two batches of one call, and within one batch for comparison.
Dml_Batch.reset();
List<Sb_Keyed__c> rows = Dml_Batch.keyed('r', 250);
Dml_Batch.quietly('insert', rows);
for (Integer other : new List<Integer>{ 20, 240 }) {
    System.debug('--- row 10 again at ' + other);
    List<Sb_Keyed__c> fresh = Dml_Batch.keyed('f', 250);
    fresh[other].Ext__c = fresh[10].Ext__c;
    try { Dml_Batch.failures('partial insert', Database.insert(fresh, false)); } catch (Exception e) { Dml_Batch.caught('partial insert', e); }
    Dml_Batch.quietly('delete', [SELECT Id FROM Sb_Keyed__c WHERE Code__c LIKE 'f%']);
    fresh = Dml_Batch.keyed('f', 250);
    fresh[other].Ext__c = fresh[10].Ext__c;
    try { upsert fresh Ext__c; System.debug('upserted by key'); } catch (Exception e) { Dml_Batch.caught('upsert by key', e); }
}
System.debug('--- a value moves from a row of the first batch to one of the second, and back');
List<Sb_Keyed__c> moved = new List<Sb_Keyed__c>();
for (Sb_Keyed__c r : rows) moved.add(new Sb_Keyed__c(Id = r.Id));
moved[10].Ext__c = 'free';
moved[240].Ext__c = 'r010';
try { update moved; System.debug('moved on'); } catch (Exception e) { Dml_Batch.caught('moved on', e); }
moved = new List<Sb_Keyed__c>();
for (Sb_Keyed__c r : rows) moved.add(new Sb_Keyed__c(Id = r.Id));
moved[10].Ext__c = 'r239';
moved[239].Ext__c = 'free2';
try { update moved; System.debug('moved back'); } catch (Exception e) { Dml_Batch.caught('moved back', e); }
