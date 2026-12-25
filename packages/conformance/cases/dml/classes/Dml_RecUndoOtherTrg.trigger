trigger Dml_RecUndoOtherTrg on Sb_Rec__c (after insert) {
    for (Sb_Rec__c r : Trigger.new) {
        if (r.Mode__c == null || !r.Mode__c.startsWith('sbusib')) continue;
        String target = r.Name + ' target';
        Sb_Rec__c t = [SELECT Id FROM Sb_Rec__c WHERE Name = :target];
        String tasks = 'a:' + target + ':%';
        if (r.Mode__c == 'sbusibkept' || r.Mode__c == 'sbusibplain') {
            t.Note__c = 'kept';
            update t;
        }
        Dml_RecTrace.log.add('before the savepoint ' + [SELECT COUNT() FROM Task WHERE Subject LIKE :tasks]);
        Savepoint sp = Database.setSavepoint();
        t.Note__c = 'undone';
        update t;
        Dml_RecTrace.log.add('before the rollback ' + [SELECT COUNT() FROM Task WHERE Subject LIKE :tasks]);
        if (r.Mode__c != 'sbusibplain') Database.rollback(sp);
        Dml_RecTrace.log.add('after the rollback ' + [SELECT COUNT() FROM Task WHERE Subject LIKE :tasks]);
        if (r.Mode__c != 'sbusibonly') {
            t.Note__c = 'again';
            update t;
        }
        Dml_RecTrace.log.add('end of the trigger ' + [SELECT COUNT() FROM Task WHERE Subject LIKE :tasks]);
    }
}
