trigger Dml_Auto on Sb_Auto__c (before insert, after insert, before update, after update) {
    for (Sb_Auto__c a : Trigger.new) {
        if (a.Name == null || !a.Name.startsWith('trace')) continue;
        Sb_Auto__c old = Trigger.isUpdate ? (Sb_Auto__c) Trigger.oldMap.get(a.Id) : null;
        System.debug(Trigger.operationType.name() + ' null=' + (a.Ref__c == null) + ' plain null=' + (a.Plain__c == null) + ' old null=' + (old == null || old.Ref__c == null));
        if (Trigger.isAfter) {
            System.debug(Trigger.operationType.name() + ' same as stored=' + (a.Ref__c == [SELECT Ref__c FROM Sb_Auto__c WHERE Id = :a.Id].Ref__c));
        }
    }
}
