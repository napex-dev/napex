trigger Dml_BatchKeyedTrg on Sb_Keyed__c (before insert, after insert, before update, after update, before delete, after delete, after undelete) {
    Dml_Batch.run('Code__c');
    if (!Dml_Batch.enabled || Trigger.isBefore || Trigger.isDelete) return;
    for (Sb_Keyed__c r : Trigger.new) {
        if (Dml_Batch.touches.containsKey(r.Code__c)) {
            String other = Dml_Batch.touches.remove(r.Code__c);
            List<Sb_Keyed__c> found = [SELECT Id FROM Sb_Keyed__c WHERE Code__c = :other];
            for (Sb_Keyed__c o : found) o.Note__c = 'touched by ' + r.Code__c;
            System.debug('touch ' + other + ' found ' + found.size());
            update found;
        }
        if (Dml_Batch.makes.containsKey(r.Code__c)) insert Dml_Batch.keyed('made', Dml_Batch.makes.remove(r.Code__c));
    }
}
