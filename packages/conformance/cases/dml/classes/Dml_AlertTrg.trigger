trigger Dml_AlertTrg on Sb_Alert__c (before insert, before update, after insert, after update) {
    List<String> seen = new List<String>();
    for (Sb_Alert__c a : Trigger.new) seen.add(a.Name + '/' + a.Code__c);
    Dml_AlertTrace.log.add((Trigger.isBefore ? 'before ' : 'after ') + Trigger.operationType.name() + ' ' + String.join(seen, ','));
    Dml_RecTrace.all.add('Alert ' + (Trigger.isBefore ? 'before ' : 'after ') + Trigger.operationType.name() + ' ' + String.join(seen, ','));
}
