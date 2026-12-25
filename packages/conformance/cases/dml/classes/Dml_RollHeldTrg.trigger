trigger Dml_RollHeldTrg on Sb_Roll__c (before update) {
    for (Sb_Roll__c r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbheld ') || r.Note__c != 'outer' || Dml_RecNest.done) continue;
        Dml_RecNest.done = true;
        try {
            insert new Sb_RollKid__c(Roll__c = r.Id);
            System.debug('child inserted');
        } catch (DmlException e) {
            System.debug('child ' + e.getDmlStatusCode(0) + ' ' + Dml_RecNest.masked(e.getDmlMessage(0), r.Id));
        }
    }
}
