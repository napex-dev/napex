// What becomes of a multi-select value a before trigger assigns (cases/dml/478): the trigger assigns the record's Note__c, and the after trigger prints what was saved.
trigger Dml_MultiTrg on Sb_Nest__c (before insert, before update, after insert, after update) {
    for (Sb_Nest__c r : Trigger.new) {
        if (r.Name != 'mp-') continue;
        if (Trigger.isBefore) {
            r.Multi__c = r.Note__c;
        } else {
            System.debug(Trigger.operationType + ' sees ' + (r.Multi__c == null ? 'null' : '[' + r.Multi__c + ']'));
        }
    }
}
