trigger Dml_FlowedUndoTrg on Sb_Flowed__c (after insert) {
    for (Sb_Flowed__c r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbu ')) continue;
        String tasks = 'flow:' + r.Name + ':%';
        if (r.Name == 'Sbu undone') {
            Savepoint sp = Database.setSavepoint();
            update new Sb_Flowed__c(Id = r.Id, Level__c = 5);
            Database.rollback(sp);
        }
        update new Sb_Flowed__c(Id = r.Id, Level__c = 1);
        System.debug('inside ' + r.Name + ' ' + [SELECT COUNT() FROM Task WHERE Subject LIKE :tasks]);
    }
}
