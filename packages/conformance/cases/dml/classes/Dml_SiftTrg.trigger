// Where a lookup filter's refusal comes against a save's triggers (cases/dml/543): the Note__c of a row named sift-trg says what the before trigger does.
trigger Dml_SiftTrg on Sb_Sift__c (before insert, before update, after insert, after update) {
    for (Sb_Sift__c r : Trigger.new) {
        if (r.Name != 'sift-trg') continue;
        System.debug('TRG ' + Trigger.operationType);
        if (!Trigger.isBefore || r.Note__c == null) continue;
        if (r.Note__c == 'fix') r.Other__c = r.Also__c;
        if (r.Note__c == 'break') r.Other__c = null;
        if (r.Note__c == 'error') r.addError('The trigger refuses.');
    }
}
