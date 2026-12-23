trigger Dml_StopTrg on Sb_Stop__c (before insert, before update, before delete, after insert, after update, after delete) {
    List<String> seen = new List<String>();
    for (Sb_Stop__c r : Trigger.isDelete ? Trigger.old : Trigger.new) seen.add(r.Name + '/' + r.Mode__c);
    Dml_StopTrace.log.add(Trigger.operationType.name() + ' ' + String.join(seen, ','));
    if (Trigger.isBefore && !Trigger.isDelete) {
        for (Sb_Stop__c r : Trigger.new) if (r.Mode__c == 'trig') r.addError('From the trigger');
    }
}
