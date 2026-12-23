trigger Trg_Entry on Sb_Entry__c (before delete) {
    for (Sb_Entry__c r : Trigger.old) Trg_EntryLog.lines.add('before delete ' + r.Name + ' met=' + r.Met__c);
}
