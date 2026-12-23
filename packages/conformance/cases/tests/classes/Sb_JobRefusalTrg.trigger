trigger Sb_JobRefusalTrg on Sb_Formula__c (before insert) {
    // Gated: only the case's own records.
    for (Sb_Formula__c r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbjr')) continue;
        System.enqueueJob(new Sb_JobRefusal('queueable ' + r.Name));
        Sb_JobRefusal.later('future ' + r.Name);
        if (r.Name.endsWith('bad')) r.addError('refused');
    }
}
