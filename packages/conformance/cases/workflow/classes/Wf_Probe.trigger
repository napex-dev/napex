trigger Wf_Probe on Sb_Wf__c (before insert, after insert, before update, after update) {
    Wf_Log.run();
}
