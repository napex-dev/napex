trigger Dml_NestRowTrg on Sb_Nest__c (before delete, after delete) {
    for (Sb_Nest__c r : Trigger.old) {
        if (r.Name != 'nd') continue;
        String event = (Trigger.isBefore ? 'before ' : 'after ') + r.Count__c;
        Dml_NestLog.log.add(event);
        if (Dml_NestLog.depth > 5) continue;
        Dml_NestLog.depth++;
        Boolean before = r.Code__c.endsWith('B');
        if (before == Trigger.isBefore) {
            if (r.Code__c.startsWith('self')) Dml_NestLog.remove(event + ' self', new Sb_Nest__c(Id = r.Id));
            if (r.Code__c.startsWith('pair')) Dml_NestLog.remove(event + ' partner', new Sb_Nest__c(Id = r.Note__c));
            if (r.Code__c.startsWith('upd')) Dml_NestLog.change(event + ' update self', new Sb_Nest__c(Id = r.Id, Code__c = 'x'));
        }
        Dml_NestLog.depth--;
    }
}
