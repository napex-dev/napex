trigger Dml_NestPeerTrg on Sb_Nest__c (before delete, after delete) {
    for (Sb_Nest__c r : Trigger.old) {
        if (!r.Name.startsWith('lk-')) continue;
        String event = (Trigger.isBefore ? 'before ' : 'after ') + r.Name;
        Dml_NestLog.log.add(event + ' old peer ' + Dml_NestLog.named(r.Peer__c));
        for (Sb_Nest__c other : [SELECT Name, Peer__c, IsDeleted FROM Sb_Nest__c WHERE Id IN :Dml_NestLog.names.keySet() AND Id != :r.Id ORDER BY Name ALL ROWS]) {
            Dml_NestLog.log.add(event + ' sees ' + other.Name + ' peer ' + Dml_NestLog.named(other.Peer__c) + ' deleted ' + other.IsDeleted);
        }
        if (Trigger.isAfter && r.Peer__c != null) Dml_NestLog.remove(event + ' peer', new Sb_Nest__c(Id = r.Peer__c));
    }
}
