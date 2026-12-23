trigger Dml_RecTrg on Sb_Rec__c (before insert, before update, after insert, after update) {
    Dml_RecTrace.see((Trigger.isBefore ? 'before ' : 'after ') + Trigger.operationType.name(), Trigger.new);
    if (Trigger.isBefore) {
        for (Sb_Rec__c r : Trigger.new) if (r.Mode__c == 'fieldbad') r.addError('Note__c', 'field bad');
    }
    if (Trigger.isAfter) {
        for (Sb_Rec__c r : Trigger.new) {
            if (r.Mode__c == 'trg') update new Sb_Rec__c(Id = r.Id, Mode__c = 'trgdone', Note__c = 'by trigger');
            if (r.Mode__c == 'afterbad') r.addError('after bad');
        }
    }
}
