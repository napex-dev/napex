trigger Dml_RecUndoTrg on Sb_Rec__c (after insert) {
    for (Sb_Rec__c r : Trigger.new) {
        if (r.Mode__c == null || !r.Mode__c.startsWith('undo')) continue;
        String tasks = 'a:' + r.Name + ':%';
        if (r.Mode__c == 'undokept' || r.Mode__c == 'undoplain') update new Sb_Rec__c(Id = r.Id, Note__c = 'kept');
        Dml_RecTrace.log.add('before the savepoint ' + [SELECT COUNT() FROM Task WHERE Subject LIKE :tasks]);
        if (r.Mode__c == 'undoplain') continue;
        Savepoint sp = Database.setSavepoint();
        update new Sb_Rec__c(Id = r.Id, Note__c = 'undone');
        Dml_RecTrace.log.add('before the rollback ' + [SELECT COUNT() FROM Task WHERE Subject LIKE :tasks]);
        Database.rollback(sp);
        Dml_RecTrace.log.add('after the rollback ' + [SELECT COUNT() FROM Task WHERE Subject LIKE :tasks]);
        if (r.Mode__c != 'undoonly') update new Sb_Rec__c(Id = r.Id, Note__c = 'again');
        Dml_RecTrace.log.add('end of the trigger ' + [SELECT COUNT() FROM Task WHERE Subject LIKE :tasks]);
    }
}
