trigger Dml_NestChildTrg on Sb_Child__c (before delete, after delete) {
    List<Sb_Parent__c> parents = [SELECT Name FROM Sb_Parent__c WHERE Id = :Trigger.old[0].Parent__c ALL ROWS];
    if (parents.isEmpty() || !parents[0].Name.startsWith('ndc-')) return;
    Dml_NestLog.log.add((Trigger.isBefore ? 'before' : 'after') + ' child ' + Trigger.old.size());
}
