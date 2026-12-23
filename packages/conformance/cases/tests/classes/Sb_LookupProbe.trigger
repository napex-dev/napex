trigger Sb_LookupProbe on Sb_Parent__c (before delete, after delete, after undelete) {
    // Gated: only the probe's own records.
    Set<Id> ids = new Set<Id>();
    for (Sb_Parent__c p : Trigger.isUndelete ? Trigger.new : Trigger.old) {
        if (p.Name != null && p.Name.startsWith('Sblp')) ids.add(p.Id);
    }
    if (ids.isEmpty()) return;
    List<Sb_Formula__c> found = [SELECT Name, Parent__c FROM Sb_Formula__c WHERE Parent__c IN :ids WITH SYSTEM_MODE ORDER BY Name];
    Sb_LookupLog.lines.add(Trigger.operationType.name() + ' finds ' + found.size());
    for (Sb_Formula__c r : [SELECT Name, Parent__c, IsDeleted FROM Sb_Formula__c WHERE Name LIKE 'Sblp%' WITH SYSTEM_MODE ORDER BY Name ALL ROWS]) {
        Sb_LookupLog.lines.add(r.Name + ' held ' + (r.Parent__c != null) + ' deleted ' + r.IsDeleted);
    }
    // Held from before the delete, and deleted after it.
    if (Trigger.isBefore) Sb_LookupLog.first = found.isEmpty() ? null : found[0].Id;
    else if (Trigger.isDelete && Sb_LookupLog.first != null) Database.delete(Sb_LookupLog.first, AccessLevel.SYSTEM_MODE);
}
